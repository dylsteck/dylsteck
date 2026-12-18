import { createFileRoute } from '@tanstack/react-router'
import { published } from '../content/published.server'
import { publishedBucket } from '../content/storage'
export const Route = createFileRoute('/media/$file')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { release } = await published()
        if (!release.media.includes(params.file)) return new Response(null, { status: 404 })
        const obj = await publishedBucket()?.get('media/' + params.file)
        if (!obj) return new Response(null, { status: 404 })
        return new Response(obj.body as any, {
          headers: {
            'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'public, no-cache',
          },
        })
      },
    },
  },
})
