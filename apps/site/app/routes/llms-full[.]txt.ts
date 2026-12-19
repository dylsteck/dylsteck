import { published, getIndex } from '../content/published.server'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/llms-full.txt')({
  server: {
    handlers: {
      GET: async () => {
        const { posts, videos } = await published()
        const { profile } = await getIndex()
        const socialLinks = profile?.links ?? []
        try {
          let content = `# Dylan Steck - Full Content\n\n`
          content += `This file contains all markdown content from [dylansteck.com](https://dylansteck.com)\n\n`

          content += `## Pages\n\n`
          content += `- [Homepage](/) - ${profile?.title}, ${profile?.role}\n`
          content += `- [RSS Feed](/rss) - RSS feed\n\n`

          const blogPosts = posts.sort((a, b) => a.slug.localeCompare(b.slug))
          if (blogPosts.length > 0) {
            content += `## Blog Posts\n\n`
            blogPosts.forEach((post) => {
              content += `- [${post.metadata.title}](/blog/${post.slug})\n`
            })
            content += `\n`
          }

          content += `## Videos\n\n`
          videos.forEach((video) => {
            content += `- [${video.title}](/video/${video.id}) - ${video.description}\n`
          })
          content += `\n`

          content += `## Contact\n\n`
          socialLinks.forEach((link) => {
            content += `- [${link.text}](${link.url})\n`
          })
          content += `\n`

          content += `${'='.repeat(80)}\n\n`

          blogPosts.forEach((post) => {
            content += `## ${post.metadata.title} - [/blog/${post.slug}](/blog/${post.slug})\n\n`
            content += post.content
            content += `\n\n${'-'.repeat(60)}\n\n`
          })

          content += `## About\n\n`
          content += `${profile?.about ?? ''}\n`
          content += `This export contains all the markdown content from his personal website at dylansteck.com.\n`

          return new Response(content, {
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'Content-Disposition': 'inline; filename="llms-full.txt"',
            },
          })
        } catch (error) {
          console.error('Error generating llms-full.txt:', error)
          return new Response('Error generating full content export', { status: 500 })
        }
      },
    },
  },
})
