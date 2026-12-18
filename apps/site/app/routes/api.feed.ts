import { published } from '../content/published.server'
import { createFileRoute } from '@tanstack/react-router'
import { publishedAtToFeedDate } from '@dylsteck/content/document'
import type { FeedItem } from '../lib/feed-types'
import { parseDate, sortFeedItems } from '../lib/feed-utils'

export const Route = createFileRoute('/api/feed')({
  server: {
    handlers: {
      GET: async () => {
        const { posts, videos, apps } = await published()
        try {
          const blogItems: FeedItem[] = posts.map((post) => {
            const date = publishedAtToFeedDate(post.metadata.publishedAt)
            const cover = post.metadata.cover?.trim()

            return {
              id: `blog-${post.slug}`,
              type: 'blog' as const,
              title: post.metadata.title,
              date,
              dateTimestamp: parseDate(date),
              imageUrl: cover || `/api/og/blog/${post.slug}`,
              url: `/blog/${post.slug}`,
              description: post.metadata.summary,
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

          return new Response(JSON.stringify({ items }), {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': 'public, no-cache',
            },
          })
        } catch (error) {
          console.error('Error generating feed:', error)
          return new Response(
            JSON.stringify({
              error: 'Failed to generate feed',
              items: [],
            }),
            {
              status: 500,
              headers: { 'Content-Type': 'application/json' },
            },
          )
        }
      },
    },
  },
})
