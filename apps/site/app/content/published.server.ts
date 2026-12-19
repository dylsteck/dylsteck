import {
  articleDocument,
  releaseIndex,
  withProfile,
  type Index,
  type Document,
} from '@dylsteck/content/release'
import type { Profile } from '@dylsteck/content/model'

import { AsyncLocalStorage } from 'node:async_hooks'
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

let recent: { etag: string; index: Index; legacy?: Release } | undefined
async function fetchCatalog(): Promise<{ etag?: string; index: Index; legacy?: Release }> {
  const bucket = publishedBucket()
  if (bucket) {
    const head = await bucket.head('live.json')
    if (!head) throw Error('No published release')
    if (recent?.etag === head.etag) return recent
    const path = head.customMetadata?.index
    if (path) {
      const index = await (await bucket.get(path))?.json<Index>()
      if (!index) throw Error('Missing release index')
      return (recent = { etag: head.etag, index })
    }
    const { release } = await published()
    const legacy = withProfile(
      release,
      await (await bucket.get('profile-v1.json'))?.json<Profile>(),
    )
    return (recent = { etag: head.etag, index: { ...releaseIndex(legacy), documents: {} }, legacy })
  }
  const { release: legacy } = await published()
  return { index: { ...releaseIndex(legacy), documents: {} }, legacy }
}
const scope = new AsyncLocalStorage<{ catalog?: ReturnType<typeof fetchCatalog> }>()
export function inRelease<T>(run: () => T) {
  return scope.run({}, run)
}
function readCatalog() {
  const request = scope.getStore()
  if (!request) return fetchCatalog()
  return (request.catalog ??= fetchCatalog())
}
export async function getIndex() {
  return (await readCatalog()).index
}
export async function getSummary(slug: string) {
  const index = await getIndex()
  return index.posts.find((p) => p.slug === slug || p.key === index.aliases[slug])
}
export async function getArticle(slug: string) {
  const { index, legacy } = await readCatalog()
  const summary = index.posts.find((p) => p.slug === slug || p.key === index.aliases[slug])
  if (!summary) return
  const post = legacy?.entries.find((e) => e.key === summary.key)
  const doc =
    legacy && post?.kind === 'post'
      ? articleDocument(post, legacy.entries)
      : await (await publishedBucket()?.get(index.documents[summary.slug]))?.json<Document>()
  if (!doc) throw Error('Missing published document')
  return { ...doc.post, metadata: doc.post, content: doc.content, galleries: doc.galleries }
}
