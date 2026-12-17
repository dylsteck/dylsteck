import { Link, createFileRoute } from '@tanstack/react-router'
import PostEditor from '../components/studio/post-editor'
import { AppEditor, VideoEditor } from '../components/studio/record-editor'
import { getApp, getPost, getVideo } from '../content/catalog'
import type { EntryKind } from '../content/types'

export const Route = createFileRoute('/studio/$kind/$id')({
  head: () => ({
    meta: [
      { title: 'Studio | Dylan Steck' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  component: StudioEntry,
})

function StudioEntry() {
  const { kind, id } = Route.useParams()
  const entryKind: EntryKind | null =
    kind === 'post' || kind === 'video' || kind === 'app' ? kind : null

  if (!entryKind) {
    return <p className="px-5 py-6 text-sm">That library section does not exist.</p>
  }

  if (entryKind === 'post') {
    const post = getPost(id)
    if (!post) return <Missing kind="post" />
    return (
      <PostEditor
        originalId={post.slug}
        metadata={post.metadata}
        blocks={post.blocks}
        frontmatterRaw={post.frontmatterRaw}
      />
    )
  }

  if (entryKind === 'video') {
    const video = getVideo(id)
    if (!video) return <Missing kind="video" />
    return <VideoEditor video={video} />
  }

  const app = getApp(id)
  if (!app) return <Missing kind="app" />
  return <AppEditor app={app} />
}

function Missing({ kind }: { kind: EntryKind }) {
  return (
    <p className="px-5 py-6 text-sm">
      No {kind} with that id is in the library.{' '}
      <Link to="/studio" className="underline">
        Back
      </Link>
    </p>
  )
}
