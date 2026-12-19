import { createFileRoute } from '@tanstack/react-router'
import { getIndex } from '../content/published.server'

export const Route = createFileRoute('/llms.txt')({
  server: {
    handlers: {
      GET: async () => {
        const { posts, videos, profile } = await getIndex()
        const socialLinks = profile?.links ?? []
        try {
          let content = `# Dylan Steck\n\n`
          content += `This is a directory of content on [dylansteck.com](https://dylansteck.com)\n\n`

          content += `## Pages\n\n`
          content += `- [Homepage](/) - ${profile?.title}, ${profile?.role}\n`
          content += `- [RSS Feed](/rss) - RSS feed\n\n`

          const blogPosts = [...posts].sort((a, b) => a.slug.localeCompare(b.slug))
          if (blogPosts.length > 0) {
            content += `## Blog Posts\n\n`
            content += `> For agents: Append \`.md\` to any blog post URL (e.g. \`/blog/agentic-workspaces.md\`), or use \`curl -H "Accept: text/markdown"\`, to receive markdown content.\n\n`
            blogPosts.forEach((post) => {
              content += `- [${post.title}](/blog/${post.slug})\n`
            })
            content += `\n`
          }

          content += `## Videos\n\n`
          videos.forEach((video) => {
            content += `- [${video.title}](/video/${video.id})\n`
          })
          content += `\n`

          content += `## Contact\n\n`
          socialLinks.forEach((link) => {
            content += `- [${link.text}](${link.url})\n`
          })
          content += `\n`

          content += `## About\n\n`
          content += `${profile?.about ?? ''}\n`

          return new Response(content, {
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
            },
          })
        } catch (error) {
          console.error('Error generating llms.txt:', error)
          return new Response('Error generating directory', { status: 500 })
        }
      },
    },
  },
})
