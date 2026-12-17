import { Outlet, createFileRoute, useParams } from '@tanstack/react-router'
import StudioShell from '../components/studio/shell'
import type { EntryKind } from '../content/types'

export const Route = createFileRoute('/studio')({
  head: () => ({
    meta: [
      { title: 'Studio | Dylan Steck' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: StudioLayout,
})

function StudioLayout() {
  const params = useParams({ strict: false }) as { kind?: string; id?: string }
  const kind = params.kind
  const id = params.id
  const active =
    (kind === 'post' || kind === 'video' || kind === 'app') && id
      ? { kind: kind as EntryKind, id }
      : undefined

  return (
    <StudioShell active={active}>
      <Outlet />
    </StudioShell>
  )
}
