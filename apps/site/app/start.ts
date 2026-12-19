import { getArticle, inRelease, getIndex } from './content/published.server'
import { scheduleCacheWrite } from './content/storage'
import { createStart, createMiddleware } from '@tanstack/react-start'

// Only public, anonymous representations. A new release or deployment selects
// a different key immediately, including after a rollback.
const publicCache = createMiddleware().server(({ request, next }) =>
  inRelease(async () => {
    const url = new URL(request.url)
    const cache = (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default
    const eligible =
      /^\/(?:feed|about|api\/feed|rss|sitemap\.xml|llms(?:-full)?\.txt|(?:blog|video|api\/og\/blog)\/[\w-]+(?:\.md)?|media\/[\w.-]+)?$/.test(
        url.pathname,
      )
    if (
      import.meta.env.DEV ||
      !cache ||
      !eligible ||
      request.method !== 'GET' ||
      (url.search &&
        !(
          url.pathname.startsWith('/api/og/blog/') &&
          ['?miniapp=true', '?width=600'].includes(url.search)
        )) ||
      ['authorization', 'cookie', 'range'].some((k) => request.headers.has(k))
    )
      return next()
    const { id } = await getIndex()
    const key = new URL(url)
    key.searchParams.set('build', import.meta.env.VITE_RELEASE_BUILD)
    key.searchParams.set('release', id)
    const accept = request.headers.get('accept') || ''
    if (url.pathname.startsWith('/blog/') && /(?:text\/(?:x-)?|application\/)markdown/.test(accept))
      key.searchParams.set('format', 'md')
    const cached = await cache.match(key.href).catch(() => undefined)
    function deliver(response: Response, status: string) {
      const out = new Response(response.body, response)
      out.headers.set('Cache-Control', 'public, no-cache')
      out.headers.set('X-Site-Cache', status)
      if (url.pathname.startsWith('/blog/')) out.headers.append('Vary', 'Accept')
      return out
    }
    if (cached) return deliver(cached, 'hit')
    const result = await next()
    const response = result.response
    if (
      response.status === 200 &&
      !response.headers.has('set-cookie') &&
      !/private|no-store/.test(response.headers.get('cache-control') || '')
    ) {
      const copy = new Response(response.clone().body, response)
      copy.headers.set('Cache-Control', 'public, max-age=86400')
      scheduleCacheWrite(cache.put(key.href, copy).catch(() => {}))
      return { ...result, response: deliver(response, 'miss') }
    }
    return result
  }),
)

const blogMarkdownMiddleware = createMiddleware().server(async ({ request, next }) => {
  const url = new URL(request.url)
  const pathname = url.pathname
  const acceptHeader = request.headers.get('accept') || ''

  const markdownPathMatch = pathname.match(/^\/blog\/([^\/]+)\.md$/)
  const blogPostMatch = pathname.match(/^\/blog\/([^\/]+)$/)

  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    blogPostMatch &&
    (markdownPathMatch ||
      acceptHeader.includes('text/markdown') ||
      acceptHeader.includes('text/x-markdown') ||
      acceptHeader.includes('application/markdown'))
  ) {
    const postId = markdownPathMatch?.[1] ?? blogPostMatch[1]
    const post = await getArticle(postId)
    if (post) {
      const processedContent = post.content
      const response = new Response(request.method === 'HEAD' ? null : processedContent, {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          ...(!markdownPathMatch ? { Vary: 'Accept' } : {}),
        },
      })
      return { request, pathname, context: {}, response } as any
    }
    if (markdownPathMatch) {
      const response = new Response(request.method === 'HEAD' ? null : 'Post not found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
      return { request, pathname, context: {}, response } as any
    }
  }

  return await next()
})

export const startInstance = createStart(() => {
  return {
    requestMiddleware: [publicCache, blogMarkdownMiddleware],
  }
})
