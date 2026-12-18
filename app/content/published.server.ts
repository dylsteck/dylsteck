import type { Release, Part } from './model'
import type { R2Bucket } from '@cloudflare/workers-types'
import { publishedBucket, snapshot } from './storage'

export function markdown(blocks: Part[], entries: Release['entries']) {
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'markdown':
          return b.source
        case 'image':
          return '![' + b.alt + '](' + b.url + ')' + (b.caption ? '\n\n' + b.caption : '')
        case 'clip':
          return '[Video](' + b.url + ')'
        case 'cast':
          return '[Cast](' + b.url + ')'
        case 'tweet':
          return '[Tweet](https://x.com/x/status/' + b.id + ')'
        case 'youtube':
          return '[Video](https://www.youtube.com/watch?v=' + b.id + ')'
        case 'comparison':
          return (
            (b.beforeLabel || 'Before') +
            ': ' +
            b.before +
            '\n\n' +
            (b.afterLabel || 'After') +
            ': ' +
            b.after
          )
        case 'gallery': {
          const g = entries.find((e) => e.kind === 'gallery' && e.key === b.id)
          return g?.kind === 'gallery'
            ? [
                g.title,
                g.description,
                ...g.items.map((i) => '- [' + i.title + '](' + i.url + ')'),
              ].join('\n')
            : ''
        }
      }
    })
    .join('\n\n')
}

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
