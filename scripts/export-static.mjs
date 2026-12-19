import sharp from 'sharp'
import { spawn } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { baseline } from '../packages/content/baseline.ts'

const release = baseline()
const out = 'apps/site/.output'
mkdirSync('.exports', { recursive: true })
const dir = mkdtempSync('.exports/render-')
cpSync(out + '/public', dir, { recursive: true })
const port = String(32000 + (process.pid % 20000))
const base = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, [out + '/server/index.mjs'], {
  env: { ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: port },
  stdio: 'inherit',
})
function write(path, data) {
  const file = join(dir, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, data)
}
async function render(url, path = url) {
  const response = await fetch(base + url, {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) throw Error(url + ' ' + response.status)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (path.endsWith('.png') && bytes.toString('ascii', 1, 4) !== 'PNG')
    throw Error(url + ' invalid PNG')
  if (path.endsWith('.html') && !bytes.includes('</html>')) throw Error(url + ' incomplete HTML')
  write(path, bytes)
}
function redirect(from, to) {
  write(
    from + '/index.html',
    '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=' +
      to +
      '"><a href="' +
      to +
      '">Continue</a>',
  )
}
try {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw Error('Renderer stopped')
    if (
      await fetch(base + '/robots.txt').then(
        (r) => r.ok,
        () => false,
      )
    )
      break
    await sleep(100)
  }
  for (const page of ['/', '/feed', '/about'])
    await render(page, page === '/' ? 'index.html' : page + '/index.html')
  for (const route of [
    '/rss',
    '/sitemap.xml',
    '/llms.txt',
    '/llms-full.txt',
    '/robots.txt',
    '/.well-known/farcaster.json',
    '/api/feed',
  ])
    await render(route)
  cpSync(dir + '/rss', dir + '/rss.xml')
  redirect('blog', '/feed?filter=blog')
  redirect('video', '/feed?filter=video')
  redirect('info', '/about')
  for (const e of release.entries) {
    if (e.kind === 'video') await render('/video/' + e.id, 'video/' + e.id + '/index.html')
    if (e.kind !== 'post') continue
    const path = '/blog/' + e.slug
    await render(path, path + '/index.html')
    await render(path + '.md')
    await render('/api/blog/' + e.slug + '/markdown')
    const image = '/api/og' + path
    await render(image, image + '.png')
    await sharp(dir + image + '.png')
      .resize(600)
      .webp({ quality: 85 })
      .toFile(dir + image + '-600.webp')
    await render(image + '?miniapp=true', image + '-mini.png')
    redirect('articles/' + e.slug, path)
    for (const [slug, key] of Object.entries(release.aliases))
      if (key === e.key && /^[a-z0-9-]+$/.test(slug)) {
        redirect('blog/' + slug, path)
        redirect('articles/' + slug, path)
        cpSync(dir + path + '.md', dir + '/blog/' + slug + '.md')
      }
  }
  write(
    '_headers',
    '/rss\n  Content-Type: application/rss+xml\n/api/feed\n  Content-Type: application/json\n/api/blog/*/markdown\n  Content-Type: text/markdown\n',
  )
  rmSync('.exports/site', { recursive: true, force: true })
  renameSync(dir, '.exports/site')
  console.log('Static release', release.id, '→ .exports/site')
} finally {
  server.kill()
  rmSync(dir, { recursive: true, force: true })
}
