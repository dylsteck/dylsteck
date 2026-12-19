import { feedItems } from '../content/feed.server'
import { createFileRoute } from '@tanstack/react-router'
export const Route = createFileRoute('/api/feed')({
  server: {
    handlers: {
      GET: async () =>
        Response.json(
          { items: await feedItems() },
          { headers: { 'Cache-Control': 'public, no-cache' } },
        ),
    },
  },
})
