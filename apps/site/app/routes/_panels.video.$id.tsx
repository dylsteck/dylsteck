import { createFileRoute } from '@tanstack/react-router'
import Video from '../components/video'
import DetailPanelToolbar from '../components/detail-panel-toolbar'
import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import { published } from '../content/published.server'
const loadVideo = createServerFn({ method: 'GET' })
  .validator((id: string) => id)
  .handler(async ({ data }) => (await published()).videos.find((v) => v.id === data) ?? null)
import { appUrl, createMiniAppEmbed } from '../sitemap'

export const Route = createFileRoute('/_panels/video/$id')({
  loader: async ({ params }) => {
    const video = await loadVideo({ data: params.id })
    if (!video) throw notFound()
    return video
  },
  head: ({ params, loaderData }) => {
    const { id } = params
    const video = loaderData
    if (!video) {
      return { meta: [{ title: 'Not found | Dylan Steck' }] }
    }
    const ogImage = video.banner ? new URL(video.banner, appUrl).href : appUrl
    const miniAppEmbed = JSON.stringify(
      createMiniAppEmbed('Watch Video', ogImage, `${appUrl}/video/${video.id}`),
    )
    return {
      meta: [
        { title: `${video.title} | Dylan Steck` },
        { name: 'description', content: video.description },
        { property: 'og:title', content: video.title },
        { property: 'og:description', content: video.description },
        { property: 'og:type', content: 'video.episode' },
        { property: 'og:url', content: `${appUrl}/video/${video.id}` },
        { property: 'og:image', content: ogImage },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: video.title },
        { name: 'twitter:description', content: video.description },
        { name: 'twitter:image', content: ogImage },
        { name: 'fc:frame', content: miniAppEmbed },
        { name: 'fc:miniapp', content: miniAppEmbed },
      ],
    }
  },
  component: VideoPage,
})

function VideoPage() {
  const video = Route.useLoaderData()

  return (
    <div className="video-panel">
      <DetailPanelToolbar label="video" controlsId="video-content" />
      <section id="video-content" className="video-redirect w-full max-w-4xl text-center">
        <Video video={video} />
      </section>
    </div>
  )
}
