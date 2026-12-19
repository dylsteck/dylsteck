import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  renameSync,
  existsSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { getPlatformProxy } from 'wrangler'
import { baseline } from '@dylsteck/content/baseline'
import { entrySchema, mediaKeys, validateRelease, type Release } from '@dylsteck/content/model'
import { markdown } from '@dylsteck/content/markdown'
import { hydrate } from './publish'
import type { Bindings } from './api'

process.umask(0o077)
const [action, arg] = process.argv.slice(2)
const root = resolve('../..')
const tables = ['drafts', 'history', 'releases'] as const
const buckets = ['ORIGINALS', 'RELEASES'] as const
const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
function validate(release: Release) {
  const entries = release.entries.map((e) => entrySchema.parse(e))
  validateRelease(entries)
  if (new Set(entries.map((e) => e.key)).size !== entries.length) throw Error('Duplicate entry key')
  if (JSON.stringify(mediaKeys(entries).sort()) !== JSON.stringify([...release.media].sort()))
    throw Error('Media mismatch')
  for (const slug of Object.keys(release.aliases))
    if (!/^[a-z0-9-]+$/.test(slug)) throw Error('Invalid alias')
  console.log(release.id, entries.length, 'entries,', release.media.length, 'uploads')
}
function writeContent(path: string, release: Release) {
  validate(release)
  mkdirSync(path, { recursive: true })
  writeFileSync(join(path, 'live.json'), JSON.stringify(release))
}
async function backup(env: Bindings) {
  const folder = join(root, '.backups')
  mkdirSync(folder, { recursive: true })
  const dir = mkdtempSync(join(folder, 'studio-'))
  const before = await env.RELEASES.head('live.json')
  if (!before) throw Error('No release to back up')
  const rows: Record<string, unknown[][]> = {}
  for (const table of tables) rows[table] = await env.DB.prepare('SELECT * FROM ' + table).raw()
  const objects: {
    binding: (typeof buckets)[number]
    key: string
    hash: string
    customMetadata?: Record<string, string>
    contentType?: string
  }[] = []
  for (const binding of buckets) {
    const bucket = env[binding]
    let cursor: string | undefined
    do {
      const list = await bucket.list({ cursor })
      for (const { key } of list.objects) {
        const object = await bucket.get(key)
        if (!object) throw Error('Object changed during backup')
        const bytes = Buffer.from(await object.arrayBuffer())
        const hash = digest(bytes)
        writeFileSync(join(dir, hash), bytes)
        objects.push({
          binding,
          key,
          hash,
          customMetadata: object.customMetadata,
          contentType: object.httpMetadata?.contentType,
        })
      }
      cursor = list.truncated ? list.cursor : undefined
    } while (cursor)
  }
  if (before.etag !== (await env.RELEASES.head('live.json'))?.etag)
    throw Error('Release changed, retry backup')
  const data = Buffer.from(JSON.stringify({ rows, objects }))
  writeFileSync(join(dir, 'manifest.json'), data)
  writeFileSync(join(dir, 'sha256'), digest(data))
  console.log('Private backup', dir)
  return { rows, objects }
}
async function restore(env: Bindings, dir: string) {
  const data = readFileSync(join(dir, 'manifest.json'))
  if (digest(data) !== readFileSync(join(dir, 'sha256'), 'utf8')) throw Error('Invalid manifest')
  const { rows, objects } = JSON.parse(data.toString()) as Awaited<ReturnType<typeof backup>>
  for (const o of objects) {
    if (
      !buckets.includes(o.binding) ||
      !/^[a-f0-9]{64}$/.test(o.hash) ||
      digest(readFileSync(join(dir, o.hash))) !== o.hash
    )
      throw Error('Invalid backup object')
  }
  for (const stmt of readFileSync('schema.sql', 'utf8')
    .split(/;\n(?=CREATE|$)/)
    .filter((s) => s.trim()))
    await env.DB.prepare(stmt).run()
  for (const table of tables) {
    for (const row of rows[table])
      await env.DB.prepare(
        'INSERT INTO ' + table + ' VALUES (' + row.map(() => '?').join(',') + ')',
      )
        .bind(...row)
        .run()
    const count = await env.DB.prepare('SELECT count(*) AS n FROM ' + table).first<number>('n')
    if (count !== rows[table].length) throw Error('Restore mismatch')
  }
  for (const o of objects) {
    await env[o.binding].put(o.key, readFileSync(join(dir, o.hash)), {
      customMetadata: o.customMetadata,
      httpMetadata: { contentType: o.contentType },
    })
    const check = await env[o.binding].get(o.key)
    if (!check || digest(new Uint8Array(await check.arrayBuffer())) !== o.hash)
      throw Error('Restore mismatch')
  }
  console.log(
    'Verified',
    rows.drafts.length,
    'drafts,',
    rows.history.length,
    'checkpoints and',
    objects.length,
    'objects',
  )
}
async function run() {
  if (action === 'check') {
    validate(baseline())
    return
  }
  if (!['backup', 'restore', 'pull', 'export'].includes(action))
    throw Error('Unknown archive command')
  const remote =
    (action === 'pull' && arg !== '--local') || (action === 'backup' && arg === '--remote')
  const folder = join(root, '.wrangler')
  mkdirSync(folder, { recursive: true })
  const temp = mkdtempSync(join(folder, 'archive-'))
  const dest = action === 'restore' ? mkdtempSync(join(folder, 'restored-')) : join(folder, 'state')
  const config = JSON.parse(readFileSync('wrangler.jsonc', 'utf8'))
  delete config.assets
  delete config.routes
  delete config.main
  if (remote) {
    if (action === 'pull') {
      config.d1_databases = []
      config.r2_buckets = config.r2_buckets.filter(
        (b: { binding: string }) => b.binding === 'RELEASES',
      )
    }
    for (const binding of [...config.r2_buckets, ...config.d1_databases]) binding.remote = true
  }
  const configPath = join(temp, 'wrangler.json')
  writeFileSync(configPath, JSON.stringify(config))
  const proxy = await getPlatformProxy<Bindings>({
    configPath,
    remoteBindings: remote,
    persist: remote ? false : { path: join(dest, 'v3') },
  })
  try {
    if (action === 'backup') return await backup(proxy.env)
    if (action === 'restore') {
      if (!arg) throw Error('Supply a private backup directory')
      await restore(proxy.env, resolve(root, arg))
      console.log('Isolated Wrangler state', dest)
      return
    }
    const bucket = proxy.env.RELEASES
    const live = await bucket.get('live.json')
    if (!live) throw Error('Missing live release')
    const release = await hydrate(bucket, await live.json<Release>())
    const path = action === 'pull' ? join(root, '.content') : join(root, '.exports', 'content')
    const next = join(temp, 'content')
    writeContent(next, release)
    if (action === 'export')
      for (const e of release.entries)
        if (e.kind === 'post')
          writeFileSync(join(next, e.slug + '.md'), markdown(e.blocks, release.entries))
    for (const file of release.media) {
      mkdirSync(join(next, 'media'), { recursive: true })
      const object = await bucket.get('media/' + file)
      if (!object) throw Error('Missing published media')
      writeFileSync(join(next, 'media', file), Buffer.from(await object.arrayBuffer()))
    }
    mkdirSync(resolve(path, '..'), { recursive: true })
    if (existsSync(path)) renameSync(path, join(temp, 'previous'))
    renameSync(next, path)
    console.log('Published snapshot', path)
  } finally {
    await proxy.dispose()
    rmSync(temp, { recursive: true, force: true })
  }
}
await run()
