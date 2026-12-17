import fs from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Connect, Plugin, ViteDevServer } from 'vite'
import {
  blankPostFile,
  isPostSlug,
  isYouTubeId,
  parsePostFile,
  serializePostFile,
  todayISO,
  validatePost,
} from '../content/document.ts'
import type { Block, PostMetadata } from '../content/types'

const POSTS_DIR = path.resolve('app/blog/posts')
const VIDEOS_PATH = path.resolve('app/video/videos.json')
const APPS_PATH = path.resolve('app/apps/apps.json')

type VideoRecord = {
  id: string
  date: string
  title: string
  description?: string
  banner: string
  type: 'video'
}

type AppRecord = {
  name: string
  imageUrl: string
  url: string
  hidden?: boolean
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(body))
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > 1_000_000) throw new Error('Payload too large')
    chunks.push(buffer)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function postPath(slug: string): string {
  if (!isPostSlug(slug)) throw new Error('Slug can only use lowercase letters, numbers, and dashes')
  const file = path.resolve(POSTS_DIR, `${slug}.md`)
  if (!file.startsWith(POSTS_DIR + path.sep)) throw new Error('Invalid slug')
  return file
}

function readArray<T>(file: string): T[] {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T[]
}

function writeArray(file: string, value: unknown) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n')
}

function asMeta(value: unknown): PostMetadata {
  if (!value || typeof value !== 'object') throw new Error('Missing post details')
  const meta = value as PostMetadata
  return {
    title: String(meta.title ?? ''),
    publishedAt: String(meta.publishedAt ?? ''),
    summary: String(meta.summary ?? ''),
    image: meta.image ? String(meta.image) : undefined,
    cover: meta.cover ? String(meta.cover) : undefined,
    status: meta.status === 'draft' ? 'draft' : 'published',
  }
}

function asBlocks(value: unknown): Block[] {
  if (!Array.isArray(value)) throw new Error('Missing blocks')
  return value.map((block) => {
    if (!block || typeof block !== 'object') throw new Error('Invalid block')
    const { _key, ...rest } = block as Block & { _key?: string }
    return rest
  })
}

function isAppName(name: string): boolean {
  return name.trim().length > 0 && name.length <= 80 && !name.includes('/') && !name.includes('\\') && !name.includes('\n')
}

function isHttpUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://')
}

function savePost(input: {
  originalId?: string
  id?: string
  meta?: unknown
  blocks?: unknown
  frontmatterRaw?: unknown
}) {
  const id = String(input.id ?? '')
  const originalId = String(input.originalId ?? id)
  const meta = asMeta(input.meta)
  if (meta.status !== 'draft') meta.status = undefined
  const blocks = asBlocks(input.blocks)
  const error = validatePost(meta, blocks)
  if (error) throw new Error(error)
  const file = postPath(id)
  const previous = postPath(originalId)
  if (id !== originalId && fs.existsSync(file)) throw new Error('A post with that slug already exists')
  if (!fs.existsSync(previous) && !fs.existsSync(file)) throw new Error('Post not found')
  const frontmatterRaw = typeof input.frontmatterRaw === 'string' ? input.frontmatterRaw : undefined
  const originalFile = fs.existsSync(previous) ? fs.readFileSync(previous, 'utf8') : undefined
  fs.writeFileSync(file, serializePostFile(meta, blocks, frontmatterRaw, originalFile))
  if (id !== originalId && previous !== file && fs.existsSync(previous)) fs.unlinkSync(previous)
}

function createPost(input: { id?: string; title?: string }) {
  const title = String(input.title ?? '').trim()
  const id = String(input.id ?? '')
  if (!title) throw new Error('A title is required')
  const file = postPath(id)
  if (fs.existsSync(file)) throw new Error('A post with that slug already exists')
  fs.writeFileSync(file, blankPostFile(title, todayISO()))
}

function deletePost(id: string) {
  const file = postPath(id)
  if (!fs.existsSync(file)) throw new Error('Post not found')
  const parsed = parsePostFile(fs.readFileSync(file, 'utf8'))
  if (parsed.metadata.status !== 'draft') {
    throw new Error('Published posts stay in git. Mark it as a draft before deleting.')
  }
  fs.unlinkSync(file)
}

function saveVideo(input: { originalId?: string; video?: VideoRecord }) {
  const video = input.video
  if (!video) throw new Error('Missing video')
  const id = String(video.id ?? '')
  const originalId = String(input.originalId ?? id)
  if (!isYouTubeId(id)) throw new Error('That does not look like a YouTube id')
  if (!String(video.title ?? '').trim()) throw new Error('A title is required')
  if (!String(video.date ?? '').trim()) throw new Error('A date is required')
  const videos = readArray<VideoRecord>(VIDEOS_PATH)
  if (id !== originalId && videos.some((item) => item.id === id)) {
    throw new Error('A video with that id already exists')
  }
  const next: VideoRecord = {
    id,
    date: String(video.date),
    title: String(video.title),
    description: video.description ? String(video.description) : undefined,
    banner: String(video.banner ?? ''),
    type: 'video',
  }
  const index = videos.findIndex((item) => item.id === originalId)
  if (index === -1) videos.push(next)
  else videos[index] = next
  writeArray(VIDEOS_PATH, videos)
}

function deleteVideo(id: string) {
  const videos = readArray<VideoRecord>(VIDEOS_PATH)
  const next = videos.filter((item) => item.id !== id)
  if (next.length === videos.length) throw new Error('Video not found')
  writeArray(VIDEOS_PATH, next)
}

function saveApp(input: { originalName?: string; app?: AppRecord }) {
  const app = input.app
  if (!app) throw new Error('Missing app')
  const name = String(app.name ?? '').trim()
  const originalName = String(input.originalName ?? name)
  if (!isAppName(name)) throw new Error('App name is invalid')
  if (!isHttpUrl(String(app.url ?? ''))) throw new Error('App URL needs to start with http:// or https://')
  if (!String(app.imageUrl ?? '').trim()) throw new Error('An image URL is required')
  const apps = readArray<AppRecord>(APPS_PATH)
  if (name !== originalName && apps.some((item) => item.name === name)) {
    throw new Error('An app with that name already exists')
  }
  const next: AppRecord = {
    name,
    imageUrl: String(app.imageUrl),
    url: String(app.url),
    ...(app.hidden ? { hidden: true } : {}),
  }
  const index = apps.findIndex((item) => item.name === originalName)
  if (index === -1) apps.push(next)
  else apps[index] = next
  writeArray(APPS_PATH, apps)
}

function deleteApp(name: string) {
  const apps = readArray<AppRecord>(APPS_PATH)
  const next = apps.filter((item) => item.name !== name)
  if (next.length === apps.length) throw new Error('App not found')
  writeArray(APPS_PATH, next)
}

function handle(body: unknown) {
  if (!body || typeof body !== 'object') throw new Error('Invalid request')
  const action = (body as { action?: string }).action
  if (action === 'save-post') savePost(body as never)
  else if (action === 'create-post') createPost(body as never)
  else if (action === 'delete-post') deletePost(String((body as { id?: string }).id ?? ''))
  else if (action === 'save-video') saveVideo(body as never)
  else if (action === 'delete-video') deleteVideo(String((body as { id?: string }).id ?? ''))
  else if (action === 'save-app') saveApp(body as never)
  else if (action === 'delete-app') deleteApp(String((body as { name?: string }).name ?? ''))
  else throw new Error('Unknown action')
}

export function studioDevPlugin(): Plugin {
  const middleware: Connect.NextHandleFunction = async (req, res, next) => {
    const url = new URL(req.url ?? '', 'http://localhost')
    if (url.pathname !== '/api/studio') return next()
    if (req.method !== 'POST') {
      send(res, 405, { error: 'Method not allowed' })
      return
    }
    try {
      handle(await readJson(req))
      send(res, 200, { ok: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Save failed'
      send(res, 400, { error: message })
    }
  }

  const attach = (server: ViteDevServer) => {
    server.middlewares.use(middleware)
  }

  return {
    name: 'studio-dev',
    apply: 'serve',
    configureServer: attach,
  }
}
