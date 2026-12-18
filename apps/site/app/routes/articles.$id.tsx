import { published } from '../content/published.server'
import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import ArticleRedirect from '../components/article-redirect'
import { postYear } from '@dylsteck/content/document'
import { appUrl, bannerImg, createMiniAppEmbed } from '../sitemap'

const getArticleMeta = createServerFn({ method: 'GET' })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const post = (await published()).find(id)
    if (!post) return null
    return {
      title: post.metadata.title,
      summary: post.metadata.summary,
      publishedAt: post.metadata.publishedAt,
      cover: post.metadata.cover ? new URL(post.metadata.cover,appUrl).href : undefined,
    }
  })

export const Route = createFileRoute('/articles/$id')({
  loader: ({ params }) => getArticleMeta({ data: params.id }),
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return { meta: [{ title: 'Not found | Dylan Steck' }] }
    }
    const { id } = params
    const year = postYear(loaderData.publishedAt)
    const useLegacyImage = year <= 2023
    const ogImage = useLegacyImage
      ? loaderData.cover || bannerImg
      : `${appUrl}/api/og/blog/${id}`
    const miniappImage = useLegacyImage
      ? loaderData.cover || bannerImg
      : `${appUrl}/api/og/blog/${id}?miniapp=true`
    const miniAppEmbed = JSON.stringify(
      createMiniAppEmbed('Read Post', miniappImage, `${appUrl}/blog/${id}`)
    )
    return {
      meta: [
        { title: `${loaderData.title} | Dylan Steck` },
        { name: 'description', content: loaderData.summary },
        { property: 'og:title', content: loaderData.title },
        { property: 'og:description', content: loaderData.summary },
        { property: 'og:type', content: 'article' },
        { property: 'og:url', content: `${appUrl}/articles/${id}` },
        { property: 'og:image', content: ogImage },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: loaderData.title },
        { name: 'twitter:description', content: loaderData.summary },
        { name: 'twitter:image', content: ogImage },
        { name: 'fc:frame', content: miniAppEmbed },
        { name: 'fc:miniapp', content: miniAppEmbed },
      ],
    }
  },
  component: ArticlePage,
})

function ArticlePage() {
  const { id } = Route.useParams()

  return (
    <div className="max-w-xl mx-4 lg:mx-auto px-2 md:px-0">
      <ArticleRedirect id={id} />
    </div>
  )
}
