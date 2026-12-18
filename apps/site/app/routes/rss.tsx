import MarkdownIt from 'markdown-it'
import { published } from '../content/published.server'
import { createFileRoute } from '@tanstack/react-router'
import { appUrl } from '../lib/site'

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c: string): string => {
    switch (c) {
      case '<':
        return '&lt;'
      case '>':
        return '&gt;'
      case '&':
        return '&amp;'
      case "'":
        return '&apos;'
      case '"':
        return '&quot;'
      default:
        return c
    }
  })
}

const rssMarkdown = new MarkdownIt({ html: false })
function processMarkdownForRSS(content: string) {
  return rssMarkdown
    .render(content)
    .replaceAll(']]>', ']]&gt;')
    .replaceAll('src="/media/', 'src="' + appUrl + '/media/')
}

export const Route = createFileRoute('/rss')({
  server: {
    handlers: {
      GET: async () => {
        const allBlogs = (await published()).posts
        const itemsXml = allBlogs
          .sort((a, b) => {
            if (new Date(a.metadata.publishedAt) > new Date(b.metadata.publishedAt)) {
              return -1
            }
            return 1
          })
          .map((post: any) => {
            const description = post.metadata.summary ? escapeXml(post.metadata.summary) : ''
            const fullContent = post.content ? processMarkdownForRSS(post.content) : ''
            const imageUrl = post.metadata.cover ?? ''
            const imageType = imageUrl.endsWith('.png') ? 'image/png' : 'image/jpeg'
            const enclosure = imageUrl
              ? `<enclosure url="${escapeXml(new URL(imageUrl, appUrl).href)}" type="${imageType}" />`
              : ''
            return `<item>
          <title>${escapeXml(post.metadata.title)}</title>
          <link>${`${appUrl}/blog/${post.slug}`}</link>
          <description>${description}</description>
          <content:encoded><![CDATA[${fullContent}]]></content:encoded>
          ${enclosure}
          <pubDate>${new Date(post.metadata.publishedAt).toUTCString()}</pubDate>
        </item>`
          })
          .join('\n')

        const rssFeed = `<?xml version="1.0" encoding="UTF-8" ?>
  <rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
    <channel>
        <title>Dylan Steck</title>
        <link>${appUrl}</link>
        <description>This is Dylan Steck's RSS feed</description>
        ${itemsXml}
    </channel>
  </rss>`

        return new Response(rssFeed, {
          headers: {
            'Content-Type': 'text/xml',
          },
        })
      },
    },
  },
})
