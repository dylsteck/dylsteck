import { getIndex } from './published.server'
import { publishedAtToFeedDate } from '@dylsteck/content/document'
import type { FeedItem } from '../lib/feed-types'
import { parseDate, sortFeedItems } from '../lib/feed-utils'

export async function feedItems() {
  const { posts, videos, apps } = await getIndex()
  const blogItems: FeedItem[] = posts.map((post) => {
    const date = publishedAtToFeedDate(post.publishedAt)
    const cover = post.cover?.trim()

    return {
      id: `blog-${post.slug}`,
      type: 'blog' as const,
      title: post.title,
      leadImage: post.leadImage,
      date,
      dateTimestamp: parseDate(date),
      imageUrl:
        cover || `/api/og/blog/${post.slug}${import.meta.env.VITE_STATIC_EXPORT ? '.png' : ''}`,
      url: `/blog/${post.slug}`,
      description: post.summary,
    }
  })

  const videoItems: FeedItem[] = videos.map((video) => ({
    id: `video-${video.id}`,
    type: 'video' as const,
    title: video.title,
    date: video.date,
    dateTimestamp: parseDate(video.date),
    imageUrl: video.banner && video.banner.trim() ? video.banner : undefined,
    url: `/video/${video.id}`,
    description: video.description,
  }))

  const appFeedItems: FeedItem[] = apps.map((a) => ({
    id: 'app-' + a.key,
    type: 'app',
    title: a.title,
    imageUrl: a.imageUrl,
    url: a.url,
  }))
  const items = sortFeedItems([...blogItems, ...videoItems, ...appFeedItems])

  return items
}
