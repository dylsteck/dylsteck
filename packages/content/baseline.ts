import { GalleryItemType } from './media'
import { existsSync, readFileSync } from 'node:fs'
import { entrySchema, validateRelease, type Release } from './model'

export function sample(): Release {
  return {
    id: 'example',
    aliases: {},
    media: [],
    entries: [
      {
        kind: 'profile',
        key: 'site-profile',
        title: 'Example author',
        role: 'Writer',
        intro: 'Sample site',
        description: 'Example site',
        portrait: '',
        about: 'A sample profile.',
        links: [],
      },
      {
        kind: 'post',
        key: 'post-example',
        title: 'Example post',
        publishedAt: '2025-01-01',
        slug: 'example',
        summary: 'Sample post',
        cover: '',
        blocks: [
          { type: 'markdown', source: 'This is sample content.' },
          { type: 'gallery', id: 'picks' },
        ],
      },
      {
        kind: 'gallery',
        key: 'picks',
        title: 'Example picks',
        description: 'Sample',
        items: [
          {
            type: GalleryItemType.article,
            title: 'Example',
            url: 'https://example.org',
            imageUrl: '/favicon.ico',
          },
        ],
      },
    ],
  }
}

// Dev and offline builds only. Workers use their published R2 binding.
export function baseline(): Release {
  const path = new URL('../../.content/live.json', import.meta.url)
  if (!existsSync(path)) return sample()
  const data: Release = JSON.parse(readFileSync(path, 'utf8'))
  data.entries = data.entries.map((e) => entrySchema.parse(e))
  validateRelease(data.entries)
  return data
}
