import { createFileRoute } from '@tanstack/react-router'
import { getPublishedBlogPosts } from '../blog/utils'
import { publishedAtToFeedDate } from '../content/document'
import { videos } from '../video/videos'
import { appFeedItems } from '../lib/app-feed'
import type { FeedItem } from '../lib/feed-types'
import { CACHE_CONTROL } from '../lib/constants'
import { parseDate, sortFeedItems } from '../lib/feed-utils'

export const Route = createFileRoute('/api/feed')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const blogItems: FeedItem[] = getPublishedBlogPosts().map((post) => {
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

          const items = sortFeedItems([...blogItems, ...videoItems, ...appFeedItems])

          return new Response(JSON.stringify({ items }), {
            headers: {
              'Content-Type': 'application/json',
              'Cache-Control': CACHE_CONTROL.RECENT,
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
            }
          )
        }
      },
    },
  },
})
