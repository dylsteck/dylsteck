export type EntryKind = 'post' | 'video' | 'app'
export type EntryStatus = 'draft' | 'published'

export type BlockType =
  | 'markdown'
  | 'image'
  | 'tweet'
  | 'cast'
  | 'gallery'
  | 'youtube'
  | 'comparison'

type MarkdownBlock = { type: 'markdown'; source: string }

type ImageBlock = {
  type: 'image'
  url: string
  alt: string
  /** Original slice. Used so an unedited block round-trips byte for byte. */
  raw?: string
}

type TaggedBlock = {
  type: 'tweet' | 'cast' | 'gallery' | 'youtube'
  id?: string
  url?: string
  raw?: string
}

type ComparisonBlock = {
  type: 'comparison'
  before: string
  after: string
  beforeLabel?: string
  afterLabel?: string
  raw?: string
}

export type Block = MarkdownBlock | ImageBlock | TaggedBlock | ComparisonBlock

export type PostMetadata = {
  title: string
  publishedAt: string
  summary: string
  image?: string
  cover?: string
  status?: EntryStatus
}
