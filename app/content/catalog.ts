import { apps, type App } from '../apps/apps'
import { getBlogPosts } from '../blog/utils'
import { parseDate } from '../lib/feed-utils'
import { publishedAtToFeedDate } from './document'
import type { EntryKind, EntryStatus } from './types'
import { videos } from '../video/videos'

export type LibraryEntry = {
  kind: EntryKind
  id: string
  title: string
  date?: string
  status: EntryStatus
  timestamp: number
  publicHref: string
}

export function listEntries(): LibraryEntry[] {
  const posts: LibraryEntry[] = getBlogPosts().map((post) => ({
    kind: 'post',
    id: post.slug,
    title: post.metadata.title,
    date: publishedAtToFeedDate(post.metadata.publishedAt),
    status: post.metadata.status === 'draft' ? 'draft' : 'published',
    timestamp: new Date(`${post.metadata.publishedAt}T00:00:00`).getTime(),
    publicHref: `/blog/${post.slug}`,
  }))

  const videoEntries: LibraryEntry[] = videos.map((video) => ({
    kind: 'video',
    id: video.id,
    title: video.title,
    date: video.date,
    status: 'published',
    timestamp: parseDate(video.date),
    publicHref: `/video/${video.id}`,
  }))

  const appEntries: LibraryEntry[] = apps.map((app) => ({
    kind: 'app',
    id: app.name,
    title: app.name,
    status: app.hidden ? 'draft' : 'published',
    timestamp: 0,
    publicHref: app.url,
  }))

  return [...posts, ...videoEntries, ...appEntries].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'draft' ? -1 : 1
    return b.timestamp - a.timestamp
  })
}

export function getPost(slug: string) {
  return getBlogPosts().find((post) => post.slug === slug) ?? null
}

export function getVideo(id: string) {
  return videos.find((video) => video.id === id) ?? null
}

export function getApp(name: string): App | null {
  return apps.find((app) => app.name === name) ?? null
}
