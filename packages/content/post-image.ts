export const defaultBanner =
  'https://res.cloudinary.com/dz3c2rl2o/image/upload/v1704144251/media/dsmetacard.png'

export function postImages(post: { publishedAt: string; cover?: string }, slug: string) {
  if (post.publishedAt && post.publishedAt.slice(0, 4) <= '2023') {
    const image = post.cover || defaultBanner
    return { ogImage: image, miniappImage: image }
  }
  const ogImage = '/api/og/blog/' + encodeURIComponent(slug)
  return { ogImage, miniappImage: ogImage + '?miniapp=true' }
}
