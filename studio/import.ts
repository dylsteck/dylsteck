import { parsePostFile } from '../app/content/document'
import { entrySchema, validateRelease, type Entry, type Release } from '../app/content/model'
import { allGalleryItems } from '../app/components/gallery/items'
import { apps } from '../app/apps/apps'
import { videos } from '../app/video/videos'
import { readFileSync, readdirSync } from 'node:fs'

export function baseline(): Release {
  const posts = readdirSync('app/blog/posts')
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const slug = file.slice(0, -3)
      const source = readFileSync('app/blog/posts/' + file, 'utf8')
        .replace(
          /<style>[\s\S]*?<\/style>\s*<img [^>]*?src="([^"]+)" alt="([^"]+)"[^>]*\/>/g,
          '![$2]($1)',
        )
        .replace(/<h1 [^>]+>(.*?)<\/h1>/g, '# $1')
        .replace(/<\/?div[^>]*>/g, '')
        .replace(/<br\s*\/?>/g, '  \n')
        .replace(/^\t+/gm, '')
      const { metadata, blocks } = parsePostFile(source)
      if (metadata.status === 'draft') throw Error('Move private drafts out of the public checkout')
      const parts = blocks.flatMap<any>((b) => {
        if (b.type !== 'markdown')
          return [
            {
              ...b,
              ...(slug === 'bring-your-coin-with-you' && b.type === 'image' ? { width: 65 } : {}),
            },
          ]
        return b.source
          .split(/(<video [^>]+><\/video>)/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => {
            const video = s.match(/^<video src="([^"]+)"/)
            return video ? { type: 'clip', url: video[1] } : { type: 'markdown', source: s }
          })
      })
      return { kind: 'post', key: 'post-' + slug, slug, cover: '', ...metadata, blocks: parts }
    })
  const entries: Entry[] = [
    ...posts,
    ...apps.map((a, i) => ({
      ...a,
      title: a.name,
      hidden: !!a.hidden,
      key: 'app-' + i,
      kind: 'app',
    })),
    ...videos.map((v) => ({
      ...v,
      description: v.description || '',
      banner: v.banner || '',
      key: 'video-' + v.id,
      kind: 'video',
    })),
    ...allGalleryItems.map((g) => ({
      ...g,
      items: [...g.items].sort((a, b) => a.title.localeCompare(b.title)),
      title: g.name,
      key: g.id,
      kind: 'gallery',
    })),
  ].map((e) => entrySchema.parse(e))
  validateRelease(entries)
  return { id: 'baseline', entries, aliases: {}, media: [] }
}
