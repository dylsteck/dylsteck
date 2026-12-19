import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import Image from '../components/image'
import { appUrl, bannerImg, createMiniAppEmbed } from '../sitemap'
import Markdown from 'react-markdown'
import DetailPanelToolbar from '../components/detail-panel-toolbar'

const miniAppEmbed = JSON.stringify(createMiniAppEmbed())

export const Route = createFileRoute('/_panels/about')({
  head: () => ({
    meta: [
      { title: 'About | Dylan Steck' },
      { name: 'description', content: 'Information about Dylan Steck' },
      { property: 'og:title', content: 'About' },
      { property: 'og:description', content: 'Information about Dylan Steck' },
      { property: 'og:image', content: bannerImg },
      { property: 'og:url', content: `${appUrl}/about` },
      { property: 'og:site_name', content: 'Dylan Steck' },
      { property: 'og:locale', content: 'en_US' },
      { property: 'og:type', content: 'website' },
      { name: 'fc:frame', content: miniAppEmbed },
      { name: 'fc:miniapp', content: miniAppEmbed },
    ],
  }),
  component: AboutPage,
})

function AboutPage() {
  const profile = getRouteApi('/_panels').useLoaderData()
  return (
    <>
      <DetailPanelToolbar label="about" controlsId="about-content" />
      <section
        id="about-content"
        className="detail-content mx-auto w-full max-w-4xl px-6 pt-12 pb-12 min-[900px]:w-[70%] sm:px-8 sm:pt-16"
      >
        <div className="max-w-xl">
          <h1 className="mb-6 text-2xl font-semibold tracking-tight">About</h1>
          {profile?.portrait && (
            <Image
              src={profile.portrait}
              alt={profile.title}
              width={260}
              height={260}
              className="mb-7 h-auto w-[260px] rounded-sm"
              priority
            />
          )}
          <div className="text-sm leading-relaxed [&_p]:mb-5 [&_a]:underline [&_a]:underline-offset-4">
            <Markdown skipHtml>{profile?.about}</Markdown>
            <div className="flex flex-wrap gap-4">
              {profile?.links.map((link, i) => (
                <a key={i} href={link.url}>
                  {link.text}
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
