import { baseline } from '@dylsteck/content/baseline'
import { mkdirSync, readFileSync, writeFileSync, rmSync, statSync } from 'node:fs'
import { getPlatformProxy } from 'wrangler'
import { stage } from './publish'
import type { Bindings } from './api'

const release = baseline()
const schema = readFileSync('schema.sql', 'utf8')
const sql = (s: string) => "'" + s.replaceAll("'", "''") + "'"
const rows = release.entries.map(
  (e) =>
    'INSERT OR IGNORE INTO drafts VALUES (' + sql(e.key) + ',1,' + sql(JSON.stringify(e)) + ',0);',
)
rows.push(`INSERT OR IGNORE INTO releases VALUES (${sql(release.id)},null,0,'Initial import');`)
if (process.argv.includes('--export')) {
  mkdirSync('../../.wrangler/import', { recursive: true })
  writeFileSync('../../.wrangler/import/seed.sql', schema + '\n' + rows.join('\n'))
  writeFileSync('../../.wrangler/import/live.json', JSON.stringify(release))
} else {
  mkdirSync('dist', { recursive: true })
  // Both dev commands seed the same SQLite state on a fresh checkout.
  mkdirSync('../../.wrangler', { recursive: true })
  const lock = '../../.wrangler/seed.lock'
  for (let i = 0; ; i++) {
    try {
      mkdirSync(lock)
      break
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST' || i >= 300) throw error
      const info = statSync(lock, { throwIfNoEntry: false })
      if (info && Date.now() - info.mtimeMs > 120000) rmSync(lock, { recursive: true, force: true })
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  }
  try {
    const proxy = await getPlatformProxy<Bindings>({
      configPath: 'wrangler.jsonc',
      persist: { path: '../../.wrangler/state/v3' },
    })
    try {
      const { DB, RELEASES, ORIGINALS } = proxy.env
      const profile = release.entries.find((e) => e.kind === 'profile')
      if (profile && !(await RELEASES.head('profile-v1.json')))
        await RELEASES.put('profile-v1.json', JSON.stringify(profile))
      if (!(await RELEASES.head('live.json'))) {
        for (const stmt of schema.split(/;\n(?=CREATE|$)/).filter((s) => s.trim()))
          await DB.prepare(stmt).run()
        await DB.batch(rows.map((s) => DB.prepare(s)))
        for (const name of release.media) {
          if (!/^[a-f0-9-]{36}\.(png|jpg|gif|webp)$/.test(name))
            throw Error('Invalid media reference')
          const data = readFileSync('../../.content/media/' + name)
          const options = {
            httpMetadata: { contentType: 'image/' + name.split('.').pop()!.replace('jpg', 'jpeg') },
          }
          for (const bucket of [ORIGINALS, RELEASES])
            await bucket.put('media/' + name, data, options)
        }
        const index = await stage(RELEASES, release)
        await RELEASES.put(release.id + '.json', JSON.stringify(release))
        await RELEASES.put('live.json', JSON.stringify(release), {
          customMetadata: { index },
          onlyIf: { etagDoesNotMatch: '*' },
        })
      }
    } finally {
      await proxy.dispose()
    }
  } finally {
    rmSync(lock, { recursive: true, force: true })
  }
}
console.log('Studio baseline verified:', release.entries.length, 'entries')
