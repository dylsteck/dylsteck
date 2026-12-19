import { createServerFn } from '@tanstack/react-start'
import { getIndex } from '../content/published.server'
import { createFileRoute, Outlet } from '@tanstack/react-router'
import HomeContent from '../components/home-content'

const profile = createServerFn({ method: 'GET' }).handler(
  async () => (await getIndex()).profile ?? null,
)
export const Route = createFileRoute('/_panels')({
  loader: () => profile(),
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: loaderData.title },
            { property: 'og:title', content: loaderData.title },
            { property: 'og:description', content: loaderData.description },
            { name: 'description', content: loaderData.description },
          ],
        }
      : {},
  component: PanelLayout,
})

function PanelLayout() {
  return (
    <HomeContent profile={Route.useLoaderData()}>
      <Outlet />
    </HomeContent>
  )
}
