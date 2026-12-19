import { getSummary } from '../content/published.server'
import { createFileRoute } from '@tanstack/react-router'
import { DS_ICON_GREY_SVG } from '@dylsteck/ui/ds-icon-grey'

import regular from '@fontsource/inter/files/inter-latin-400-normal.woff?inline'
import bold from '@fontsource/inter/files/inter-latin-700-normal.woff?inline'

function font(uri: string) {
  return Uint8Array.from(atob(uri.split(',')[1]), (c) => c.charCodeAt(0)).buffer
}
const font400 = font(regular)
const font700 = font(bold)

export const Route = createFileRoute('/api/og/blog/$id')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { id } = params
        const post = await getSummary(id)

        if (!post) {
          return new Response('Post not found', { status: 404 })
        }

        const { searchParams } = new URL(request.url)
        const isMiniApp = searchParams.get('miniapp') === 'true'

        const small = !isMiniApp && searchParams.get('width') === '600'
        const width = small ? 600 : 1200
        const height = isMiniApp ? 800 : small ? 315 : 630

        const date = new Date(`${post.publishedAt}T00:00:00`)
        const formattedDate = date.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })

        const { ImageResponse } = await import('cf-workers-og')
        return ImageResponse.create(
          <div
            style={{
              fontSize: small ? 20 : 40,
              color: 'black',
              background: 'white',
              width: '100%',
              height: '100%',
              padding: isMiniApp ? '100px 100px' : small ? '40px 50px' : '80px 100px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: isMiniApp ? '520px' : small ? '320px' : '640px',
                top: '0',
                opacity: 0.45,
                width: isMiniApp ? '640px' : small ? '250px' : '500px',
                height: `${height}px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(DS_ICON_GREY_SVG)}`}
                alt=""
                width={isMiniApp ? 640 : small ? 250 : 500}
                height={height}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: isMiniApp ? '30px' : small ? '10px' : '20px',
                maxWidth: '60%',
                position: 'relative',
              }}
            >
              <h1
                style={{
                  fontSize: isMiniApp ? 72 : small ? 32 : 64,
                  fontWeight: 700,
                  color: '#000000',
                  lineHeight: 1.1,
                  margin: 0,
                  fontFamily: 'Inter',
                }}
              >
                {post.title}
              </h1>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: isMiniApp ? '12px' : small ? '4px' : '8px',
                maxWidth: '50%',
                position: 'relative',
              }}
            >
              <p
                style={{
                  fontSize: isMiniApp ? 36 : small ? 16 : 32,
                  color: '#000000',
                  margin: 0,
                  fontFamily: 'Inter',
                }}
              >
                Dylan Steck
              </p>
              <p
                style={{
                  fontSize: isMiniApp ? 36 : small ? 16 : 32,
                  color: '#000000',
                  margin: 0,
                  fontFamily: 'Inter',
                }}
              >
                {formattedDate}
              </p>
            </div>
          </div>,
          {
            width,
            height,
            fonts: [
              { name: 'Inter', data: font400, weight: 400 },
              { name: 'Inter', data: font700, weight: 700 },
            ],
            headers: {
              'Cache-Control': 'public, no-cache',
            },
          },
        )
      },
    },
  },
})
