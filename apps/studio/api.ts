import { hydrate, stage } from './publish'
import type { D1Database, R2Bucket } from '@cloudflare/workers-types'
import { entrySchema, nextRelease, type Release, type Entry } from '@dylsteck/content/model'

export type Bindings = { DB: D1Database; ORIGINALS: R2Bucket; RELEASES: R2Bucket }
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
const fail = (error: string, status = 400) => json({ error }, status)
const asset = /^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/

function imageType(bytes: Uint8Array) {
  const prefix = String.fromCharCode(...bytes.slice(0, 12))
  if (prefix.startsWith('\x89PNG\r\n\x1a\n')) return 'png'
  if (prefix.startsWith('\xff\xd8\xff')) return 'jpg'
  if (/^GIF8[79]a/.test(prefix)) return 'gif'
  if (prefix.startsWith('RIFF') && prefix.endsWith('WEBP')) return 'webp'
}

export async function api(request: Request, { DB, ORIGINALS, RELEASES }: Bindings) {
  const url = new URL(request.url)
  const path = url.pathname
  if (request.method === 'GET') {
    if (path.startsWith('/media/')) {
      const key = path.slice(7)
      const obj = asset.test(key) && (await ORIGINALS.get('media/' + key))
      if (!obj) return fail('Unknown image', 404)
      return new Response(obj.body as any, {
        headers: {
          'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }
    if (path === '/api/history') {
      const rows = await DB.prepare(
        'SELECT version,updated,body FROM history WHERE id=? ORDER BY version DESC LIMIT 40',
      )
        .bind(url.searchParams.get('key') || '')
        .all<{ version: number; updated: number; body: string }>()
      return json(rows.results.map(({ body, ...row }) => ({ ...row, entry: JSON.parse(body) })))
    }
    if (path !== '/api/library') return fail('Not found', 404)
    const [rows, live, images, releases] = await Promise.all([
      DB.prepare('SELECT body,version,updated FROM drafts ORDER BY updated DESC,id').all<{
        body: string
        version: number
        updated: number
      }>(),
      RELEASES.get('live.json'),
      ORIGINALS.list({ prefix: 'media/' }),
      DB.prepare('SELECT * FROM releases ORDER BY created DESC LIMIT 30').all(),
    ])
    if (!live) return fail('Missing published baseline', 503)
    const release = await hydrate(RELEASES, await live.json<Release>())
    const drafts = rows.results.map(({ body, ...row }) => ({ ...row, entry: JSON.parse(body) }))
    const profile = release.entries.find((e) => e.kind === 'profile')
    if (profile && !drafts.some((d) => d.entry.key === profile.key))
      drafts.push({ entry: profile, version: 0, updated: 0 })
    return json({
      drafts,
      live: release,
      media: images.objects.map((o) => '/' + o.key),
      releases: releases.results,
    })
  }
  if (
    request.method !== 'POST' ||
    request.headers.get('Origin') !== url.origin ||
    request.headers.get('X-Studio') !== '1'
  )
    return fail('Invalid request origin', 403)
  if (path === '/api/upload') {
    if (Number(request.headers.get('content-length') || Infinity) > 10 * 1024 * 1024)
      return fail('Select an image under 10 MB')
    const bytes = new Uint8Array(await request.arrayBuffer())
    const ext = imageType(bytes)
    if (!ext) return fail('Use a PNG, JPEG, WebP or GIF')
    const key = 'media/' + crypto.randomUUID() + '.' + ext
    await ORIGINALS.put(key, bytes, {
      httpMetadata: { contentType: 'image/' + (ext === 'jpg' ? 'jpeg' : ext) },
    })
    return json({ url: '/' + key })
  }
  const body = (await request.json()) as Record<string, unknown>
  if (path === '/api/save') {
    const parsed = entrySchema.safeParse(body.entry)
    if (!parsed.success || !Number.isSafeInteger(body.version)) return fail('Invalid draft')
    const e = parsed.data
    if (e.kind === 'pattern') return fail('Templates are retired')
    const data = JSON.stringify(e)
    if (data.length > 400000) return fail('This draft is too large')
    const result =
      body.version === 0
        ? await DB.prepare('INSERT OR IGNORE INTO drafts VALUES (?,1,?,?)')
            .bind(e.key, data, Date.now())
            .run()
        : await DB.prepare(
            "UPDATE drafts SET version=version+1,body=?,updated=? WHERE id=? AND version=? AND json_extract(body,'$.kind')=?",
          )
            .bind(data, Date.now(), e.key, body.version, e.kind)
            .run()
    return result.meta.changes
      ? json({ version: Number(body.version) + 1 })
      : fail('A newer version exists. Export your changes before reloading.', 409)
  }
  if (!['/api/publish', '/api/unpublish', '/api/restore'].includes(path))
    return fail('Not found', 404)
  const current = await RELEASES.get('live.json')
  if (!current) return fail('Missing baseline', 503)
  const live = await hydrate(RELEASES, await current.json<Release>())
  if (body.base !== live.id) return fail('The live site changed. Reload and review again.', 409)
  let next: Release, label: string
  if (path === '/api/restore') {
    const row = await DB.prepare('SELECT id FROM releases WHERE id=?')
      .bind(body.id)
      .first<{ id: string }>()
    const obj = row && (await RELEASES.get(row.id + '.json'))
    if (!obj) return fail('Unknown release')
    next = { ...(await hydrate(RELEASES, await obj.json<Release>())), id: crypto.randomUUID() }
    label = 'Restore ' + row!.id.slice(0, 8)
  } else {
    const draft = await DB.prepare('SELECT body FROM drafts WHERE id=? AND version=?')
      .bind(body.key, body.version)
      .first<{ body: string }>()
    if (!draft) return fail('Save or refresh before publishing', 409)
    const e: Entry = JSON.parse(draft.body)
    try {
      next = nextRelease(live, e, path === '/api/unpublish')
    } catch (err) {
      return fail((err as Error).message)
    }
    label = (path === '/api/unpublish' ? 'Unpublish ' : 'Publish ') + e.title
  }
  for (const key of next.media) {
    if (live.media.includes(key)) continue
    const obj = await ORIGINALS.get('media/' + key)
    if (!obj) return fail('Missing upload: ' + key)
    await RELEASES.put('media/' + key, obj.body, { httpMetadata: obj.httpMetadata })
  }
  const index = await stage(RELEASES, next, current.customMetadata?.index)
  const serialized = JSON.stringify(next)
  await RELEASES.put(next.id + '.json', serialized)
  const put = await RELEASES.put('live.json', serialized, {
    customMetadata: { index },
    onlyIf: { etagMatches: current.etag },
  })
  if (!put) return fail('Another publication finished first. Reload and review again.', 409)
  await DB.prepare('INSERT INTO releases VALUES (?,?,?,?)')
    .bind(next.id, live.id, Date.now(), label)
    .run()
  return json({ live: next })
}
