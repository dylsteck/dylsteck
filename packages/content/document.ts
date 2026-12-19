import { parseBlocks, serializeBlocks, validateBlock } from './blocks.ts'
import type { EntryStatus, PostMetadata } from './types'
import type { Block } from './types'

const FRONTMATTER_RE = /---\s*([\s\S]*?)\s*---/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const POST_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{6,64}$/

const KNOWN_KEYS = new Set([
  'title',
  'publishedAt',
  'summary',
  'image',
  'cover',
  'status',
])

export function isPostSlug(id: string): boolean {
  return POST_SLUG_RE.test(id)
}

export function isYouTubeId(id: string): boolean {
  return YOUTUBE_ID_RE.test(id)
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function publishedAtToFeedDate(publishedAt: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(publishedAt)
  if (!match) return publishedAt
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function postYear(publishedAt: string): number {
  return new Date(`${publishedAt}T00:00:00`).getFullYear()
}

function unquote(value: string): string {
  const wrapped = /^(['"`])([\s\S]*)\1$/.exec(value)
  return wrapped ? wrapped[2] : value
}

function quote(value: string): string {
  if (!value.includes("'")) return `'${value}'`
  if (!value.includes('"')) return `"${value}"`
  if (!value.includes('`')) return `\`${value}\``
  return `'${value.replace(/'/g, '’')}'`
}

export function parseFrontmatter(raw: string): {
  metadata: PostMetadata
  extras: Record<string, string>
} {
  const metadata: PostMetadata = { title: '', publishedAt: '', summary: '' }
  const extras: Record<string, string> = {}

  for (const line of raw.split('\n')) {
    if (!line.trim()) continue
    const splitAt = line.indexOf(': ')
    if (splitAt === -1) continue
    const key = line.slice(0, splitAt).trim()
    const value = unquote(line.slice(splitAt + 2).trim())
    if (key === 'status') {
      if (value === 'draft') metadata.status = 'draft'
      continue
    }
    if (!KNOWN_KEYS.has(key)) {
      extras[key] = value
      continue
    }
    if (key === 'title') metadata.title = value
    else if (key === 'publishedAt') metadata.publishedAt = value
    else if (key === 'summary') metadata.summary = value
    else if (key === 'image') metadata.image = value
    else if (key === 'cover') metadata.cover = value
  }

  return { metadata, extras }
}

export function parsePostFile(fileContent: string): {
  metadata: PostMetadata
  extras: Record<string, string>
  frontmatterRaw: string
  content: string
  blocks: Block[]
} {
  const match = FRONTMATTER_RE.exec(fileContent)
  if (!match) throw new Error('Missing frontmatter')
  const frontmatterRaw = match[1].trim()
  const content = fileContent.replace(FRONTMATTER_RE, '').trim()
  const { metadata, extras } = parseFrontmatter(frontmatterRaw)
  return {
    metadata,
    extras,
    frontmatterRaw,
    content,
    blocks: parseBlocks(content),
  }
}

function metaMatches(next: PostMetadata, previous: PostMetadata): boolean {
  return (
    next.title === previous.title &&
    next.publishedAt === previous.publishedAt &&
    next.summary === previous.summary &&
    (next.cover ?? '') === (previous.cover ?? '') &&
    (next.image ?? '') === (previous.image ?? '') &&
    (next.status ?? 'published') === (previous.status ?? 'published')
  )
}

function canonicalFrontmatter(meta: PostMetadata, extras: Record<string, string>): string {
  const lines = [
    `title: ${quote(meta.title)}`,
    `publishedAt: ${quote(meta.publishedAt)}`,
    `summary: ${quote(meta.summary)}`,
  ]
  if (meta.cover) lines.push(`cover: ${quote(meta.cover)}`)
  if (meta.image) lines.push(`image: ${quote(meta.image)}`)
  if (meta.status === 'draft') lines.push('status: draft')
  for (const [key, value] of Object.entries(extras)) {
    lines.push(`${key}: ${quote(value)}`)
  }
  return lines.join('\n')
}

export function serializePostFile(
  meta: PostMetadata,
  blocks: Block[],
  frontmatterRaw?: string,
  originalFile?: string,
): string {
  const body = serializeBlocks(blocks).trim()
  if (originalFile && frontmatterRaw) {
    const previous = parsePostFile(originalFile)
    if (metaMatches(meta, previous.metadata) && body === previous.content) {
      return originalFile
    }
  }
  let inner = canonicalFrontmatter(meta, {})
  if (frontmatterRaw) {
    const previous = parseFrontmatter(frontmatterRaw)
    inner = metaMatches(meta, previous.metadata)
      ? frontmatterRaw
      : canonicalFrontmatter(meta, previous.extras)
  }
  return `---\n${inner}\n---\n\n${body}\n`
}

export function blankPostFile(title: string, publishedAt: string): string {
  const meta: PostMetadata = {
    title,
    publishedAt,
    summary: '',
    status: 'draft',
  }
  return serializePostFile(meta, [{ type: 'markdown', source: '' }])
}

export function validatePost(meta: PostMetadata, blocks: Block[]): string | null {
  if (!meta.title.trim()) return 'A title is required'
  if (!DATE_RE.test(meta.publishedAt)) return 'Date needs to be YYYY-MM-DD'
  for (const block of blocks) {
    const error = validateBlock(block)
    if (error) return error
  }
  return null
}

export function todayISO(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export type { EntryStatus }
