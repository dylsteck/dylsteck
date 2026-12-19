import assert from 'node:assert/strict'
import { baseline } from '../packages/content/baseline.ts'
const live = baseline()
const example = live.entries.find((e) => e.kind === 'post')
if (!process.argv[2]) throw Error('Supply a site URL, for example http://localhost:4173')
for (const origin of process.argv.slice(2)) {
  let n = 0
  async function get(url, type, headers = {}) {
    const r = await fetch(origin + url, { headers })
    assert(r.ok, url + ' ' + r.status)
    assert(r.headers.get('content-type')?.includes(type), url + ' ' + r.headers.get('content-type'))
    n++
    return r
  }
  const home = await (await get('/', 'text/html')).text()
  if (example) assert(home.includes('/blog/' + example.slug))
  for (const [url, type] of [
    ['/about', 'text/html'],
    ['/feed', 'text/html'],
    ['/api/feed', 'application/json'],
    ['/rss', 'xml'],
    ['/robots.txt', 'text/plain'],
    ['/sitemap.xml', 'xml'],
    ['/llms.txt', 'text/plain'],
    ['/llms-full.txt', 'text/plain'],
    ['/.well-known/farcaster.json', 'json'],
  ]) {
    const text = await (await get(url, type)).text()
    assert(!text.includes('## Studio components'))
  }
  for (const e of live.entries) {
    if (e.kind === 'post') {
      const url = '/blog/' + e.slug
      const html = await (await get(url, 'text/html')).text()
      assert(html.includes('blog-article'), url)
      const md = await (await get(url + '.md', 'markdown')).text()
      const api = await (await get('/api/blog/' + e.slug + '/markdown', 'markdown')).text()
      assert.equal(md, api)
    } else if (e.kind === 'video') await (await get('/video/' + e.id, 'text/html')).arrayBuffer()
  }
  if (example) {
    for (const [args, width, height] of [
      ['', 1200, 630],
      ['?miniapp=true', 1200, 800],
      ['?width=600', 600, 315],
    ]) {
      const png = Buffer.from(
        await (await get('/api/og/blog/' + example.slug + args, 'image/png')).arrayBuffer(),
      )
      assert.equal(png.readUInt32BE(16), width)
      assert.equal(png.readUInt32BE(20), height)
    }
    for (const type of ['text/markdown', 'text/html', 'text/markdown'])
      await (await get('/blog/' + example.slug, type, { accept: type })).arrayBuffer()
  }
  console.log(origin, n, 'checks passed')
}
