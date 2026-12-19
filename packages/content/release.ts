import { profileSchema, type Entry, type Release, type Profile } from './model'
import { markdown } from './markdown'

export type Post = Extract<Entry, { kind: 'post' }>
export function withProfile(release: Release, fallback?: Profile): Release {
  if (release.entries.some((e) => e.kind === 'profile') || !fallback) return release
  return { ...release, entries: [...release.entries, profileSchema.parse(fallback)] }
}

export function articleDocument(post: Post, entries: Entry[]) {
  const galleries = entries
    .filter((e) => e.kind === 'gallery')
    .filter((g) => post.blocks.some((b) => b.type === 'gallery' && b.id === g.key))
  return { post, galleries, content: markdown(post.blocks, galleries) }
}

export function releaseIndex(release: Release) {
  const entries = release.entries
  return {
    id: release.id,
    aliases: release.aliases,
    media: release.media,
    profile: entries.find((e) => e.kind === 'profile'),
    apps: entries.filter((e) => e.kind === 'app').filter((a) => !a.hidden),
    videos: entries.filter((e) => e.kind === 'video'),
    posts: entries
      .filter((e) => e.kind === 'post')
      .map(({ blocks, ...metadata }) => {
        const first = blocks[0]
        return {
          ...metadata,
          leadImage: first?.type === 'image' ? first.url : undefined,
          components: [...new Set(blocks.map((b) => b.type))],
        }
      }),
  }
}
export type Index = ReturnType<typeof releaseIndex> & { documents: Record<string, string> }
export type Document = ReturnType<typeof articleDocument>
