import type { Release } from '@dylsteck/content/model'
import type { R2Bucket } from '@cloudflare/workers-types'
import { publishedBucket, snapshot } from './storage'
import { markdown } from '@dylsteck/content/markdown'

export async function published() {
  const bucket: R2Bucket | undefined = publishedBucket()
  const release: Release | undefined = bucket
    ? await (await bucket.get('live.json'))?.json<Release>()
    : snapshot()
  if (!release) throw new Error('Published release unavailable')
  const { entries, aliases } = release
  const posts = entries
    .filter((e) => e.kind === 'post')
    .map((e) => ({
      slug: e.slug,
      key: e.key,
      metadata: e,
      blocks: e.blocks,
      get content() {
        return markdown(e.blocks, entries)
      },
    }))
  const galleries = entries.filter((e) => e.kind === 'gallery')
  const videos = entries.filter((e) => e.kind === 'video')
  const apps = entries.filter((e) => e.kind === 'app').filter((e) => !e.hidden)
  return {
    release,
    posts,
    galleries,
    videos,
    apps,
    find: (slug: string) => posts.find((p) => p.slug === slug || aliases[slug] === p.key),
  }
}
