import { expect, test } from 'vitest'
import { baseline } from '@dylsteck/content/baseline'
import { defaultBanner, postImages } from '@dylsteck/content/post-image'
import { studioPostImage } from '../post-image'

const site = 'https://dylansteck.com'
const posts = baseline().entries.filter((e) => e.kind === 'post')

test('Studio matches public OG images for all imported posts', () => {
  for (const post of posts) {
    const url = studioPostImage(post, post, site)
    expect(url).toBe(
      post.publishedAt < '2024' ? post.cover : site + '/api/og/blog/' + post.slug,
    )
  }
})

test('legacy cover fallback and Mini App aspect ratio are preserved', () => {
  const legacy = postImages({ publishedAt: '2023-12-31' }, 'older')
  expect(legacy).toEqual({ ogImage: defaultBanner, miniappImage: defaultBanner })
  expect(postImages({ publishedAt: '2024-01-01' }, 'newer').miniappImage).toBe(
    '/api/og/blog/newer?miniapp=true',
  )
})

test('private titles, dates and slugs stay in the local preview', () => {
  const post = posts.find((p) => p.slug === '2025-recap')!
  expect(studioPostImage(post, undefined, site)).toBeUndefined()
  for (const change of [{ slug: 'private' }, { title: 'Edit' }, { publishedAt: '2026-01-01' }]) {
    expect(studioPostImage({ ...post, ...change }, post, site)).toBeUndefined()
  }
})
