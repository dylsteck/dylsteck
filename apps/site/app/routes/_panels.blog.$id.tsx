import { ContentBlock } from '@dylsteck/ui/content'
import type { Part, Collection } from '@dylsteck/content/model'
import { published } from '../content/published.server'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import ArticleOutline from '../components/article-outline'
import DetailPanelToolbar from '../components/detail-panel-toolbar'
import { usePanelLayout } from '../components/panel-layout-context'
import { formatDate } from '@dylsteck/ui/date'
import { postYear } from '@dylsteck/content/document'
import { extractArticleSections, type ArticleSection } from '@dylsteck/content/headings'
import { appUrl, bannerImg, createMiniAppEmbed } from '../sitemap'

type BlogData = {
  slug: string
  title: string
  summary: string
  publishedAt: string
  image?: string
  cover?: string
  blocks: Part[]
  galleries: Collection[]
  postYear: number
  sections: ArticleSection[]
}

const getBlogData = createServerFn({ method: 'GET' })
  .validator((id: string) => id)
  .handler(async ({ data: id }): Promise<BlogData | null> => {
    const catalog = await published()
    const post = catalog.find(id)
    if (!post) return null

    return {
      slug: post.slug,
      title: post.metadata.title,
      summary: post.metadata.summary,
      publishedAt: post.metadata.publishedAt,
      image: post.metadata.image,
      cover: post.metadata.cover ? new URL(post.metadata.cover, appUrl).href : undefined,
      blocks: post.blocks,
      galleries: catalog.galleries.filter((g) =>
        post.blocks.some((b) => b.type === 'gallery' && b.id === g.key),
      ),
      postYear: postYear(post.metadata.publishedAt),
      sections: extractArticleSections(post.content),
    }
  })

export const Route = createFileRoute('/_panels/blog/$id')({
  loader: async ({ params }) => {
    const data = await getBlogData({ data: params.id })
    if (!data) {
      throw notFound()
    }
    return data
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return { meta: [{ title: 'Not found | Dylan Steck' }] }
    }
    const { title, summary: description, publishedAt, postYear, cover } = loaderData
    const id = params.id
    const useLegacyImage = postYear <= 2023
    const ogImage = useLegacyImage ? cover || bannerImg : `${appUrl}/api/og/blog/${id}`
    const miniappImage = useLegacyImage
      ? cover || bannerImg
      : `${appUrl}/api/og/blog/${id}?miniapp=true`
    const miniAppEmbed = JSON.stringify(
      createMiniAppEmbed('Read Post', miniappImage, `${appUrl}/blog/${id}`),
    )

    return {
      links: [{ rel: 'alternate', type: 'text/markdown', href: `${appUrl}/blog/${id}.md` }],
      meta: [
        { title: `${title} | Dylan Steck` },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'article' },
        {
          property: 'article:published_time',
          content: new Date(publishedAt).toISOString(),
        },
        { property: 'og:url', content: `${appUrl}/blog/${id}` },
        { property: 'og:image', content: ogImage },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: ogImage },
        { name: 'fc:frame', content: miniAppEmbed },
        { name: 'fc:miniapp', content: miniAppEmbed },
      ],
    }
  },
  component: BlogPost,
})

function BlogPost() {
  const data = Route.useLoaderData()
  const { isExpanded } = usePanelLayout()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: data.title,
    datePublished: new Date(data.publishedAt).toISOString(),
    dateModified: new Date(data.publishedAt).toISOString(),
    description: data.summary,
    image: data.cover ? [data.cover] : data.image ? [`${appUrl}${data.image}`] : [bannerImg],
    url: `${appUrl}/blog/${data.slug}`,
    author: [
      {
        '@type': 'Person',
        name: 'Dylan Steck',
        url: 'https://dylansteck.com',
      },
    ],
  }

  return (
    <>
      <DetailPanelToolbar label="article" controlsId="blog-article" />
      {isExpanded && <ArticleOutline sections={data.sections} />}
      <section
        id="blog-article"
        className="detail-content mx-auto w-full max-w-4xl px-6 pt-12 pb-12 min-[900px]:w-[70%] sm:px-8 sm:pt-16"
      >
        <script
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
        <h1 className="title font-semibold text-2xl tracking-tighter">{data.title}</h1>
        <div className="flex justify-between items-center mt-2 mb-8 text-sm">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            {formatDate(data.publishedAt)}
          </p>
        </div>
        <article className="prose">
          {data.blocks.map((block, i) => (
            <ContentBlock key={i} block={block} galleries={data.galleries} />
          ))}
        </article>
      </section>
    </>
  )
}
