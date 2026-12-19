import type { Entry } from '@dylsteck/content/model'
import { postImages } from '@dylsteck/content/post-image'

export function studioPostImage(
  post: Extract<Entry, { kind: 'post' }>,
  published: Entry | undefined,
  site: string,
) {
  const { ogImage } = postImages(post, post.slug)
  if (!ogImage.startsWith('/api/og/blog/')) return ogImage
  // Never request a private slug or show a stale public title for an edited draft.
  if (
    published?.kind !== 'post' ||
    published.key !== post.key ||
    published.slug !== post.slug ||
    published.title !== post.title ||
    published.publishedAt !== post.publishedAt
  )
    return undefined
  return new URL(ogImage, site).href
}
