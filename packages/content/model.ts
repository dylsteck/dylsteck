import { z } from 'zod'
import { GalleryItemType } from './media'

const text = z.string()
const base = { key: text.regex(/^[a-zA-Z0-9_-]{1,100}$/), title: text }
const block = z.discriminatedUnion('type', [
  z.object({ type: z.literal('markdown'), source: text }),
  z.object({
    type: z.literal('image'),
    url: text,
    alt: text,
    width: z.number().min(15).max(100).optional(),
    caption: text.optional(),
  }),
  z.object({ type: z.literal('clip'), url: text }),
  z.object({ type: z.literal('cast'), url: text }),
  z.object({ type: z.literal('tweet'), id: text }),
  z.object({ type: z.literal('youtube'), id: text }),
  z.object({ type: z.literal('gallery'), id: text, layout: z.literal('list').optional() }),
  z.object({
    type: z.literal('comparison'),
    before: text,
    after: text,
    beforeLabel: text,
    afterLabel: text,
  }),
])
export const profileSchema = z.object({
  ...base,
  key: z.literal('site-profile'),
  kind: z.literal('profile'),
  role: text,
  intro: text,
  description: text,
  about: text,
  portrait: text,
  links: z.array(z.object({ text, url: text })),
})
export type Profile = z.infer<typeof profileSchema>
export const entrySchema = z.discriminatedUnion('kind', [
  profileSchema,
  z.object({
    ...base,
    kind: z.literal('post'),
    slug: text,
    publishedAt: text,
    summary: text,
    cover: text,
    image: text.optional(),
    blocks: z.array(block),
  }),
  z.object({ ...base, kind: z.literal('pattern'), blocks: z.array(block) }),
  z.object({
    ...base,
    kind: z.literal('gallery'),
    description: text,
    items: z.array(
      z.object({ title: text, url: text, imageUrl: text, type: z.nativeEnum(GalleryItemType) }),
    ),
  }),
  z.object({ ...base, kind: z.literal('app'), url: text, imageUrl: text, hidden: z.boolean() }),
  z.object({
    ...base,
    kind: z.literal('video'),
    id: text,
    date: text,
    description: text,
    banner: text,
  }),
])
export type Entry = z.infer<typeof entrySchema>
export type Part = z.infer<typeof block>
export type Collection = Extract<Entry, { kind: 'gallery' }>
export type Draft = { entry: Entry; version: number; updated: number }
export type Release = {
  id: string
  entries: Entry[]
  aliases: Record<string, string>
  media: string[]
}
export type Library = {
  drafts: Draft[]
  live: Release
  media: string[]
  releases: { id: string; created: number; label: string }[]
}

export function mediaKeys(entries: Entry[]) {
  return [
    ...new Set(
      Array.from(
        JSON.stringify(entries).matchAll(/\/media\/([0-9a-f-]{36}\.(?:png|jpg|gif|webp))/g),
        (m) => m[1],
      ),
    ),
  ]
}
export function validateRelease(entries: Entry[]) {
  const routes = new Set<string>()
  const galleries = new Set(entries.filter((e) => e.kind === 'gallery').map((e) => e.key))
  function url(value: string) {
    if (!/^(https?:\/\/[^\s]+|\/(?![\/\\])[^\s]*)$/i.test(value))
      throw Error('Invalid URL: ' + value)
  }
  for (const e of entries) {
    if (!e.title.trim() || e.kind === 'pattern')
      throw Error('A public entry needs a title and a supported type')
    if (e.kind === 'post' || e.kind === 'video') {
      const route = e.kind === 'post' ? e.slug : e.id
      if (
        !(e.kind === 'post' ? /^[a-z0-9-]+$/ : /^[\w-]{6,64}$/).test(route) ||
        routes.has(e.kind + route)
      )
        throw Error('Invalid or duplicate route: ' + route)
      routes.add(e.kind + route)
      if (!Number.isFinite(Date.parse(e.kind === 'post' ? e.publishedAt : e.date)))
        throw Error('Check the publication date')
    }
    if (e.kind === 'profile') {
      if (e.portrait) url(e.portrait)
      for (const link of e.links) {
        url(link.url)
        if (!link.text.trim()) throw Error('Name each profile link')
      }
    }
    if (e.kind === 'app') {
      url(e.url)
      url(e.imageUrl)
    }
    if (e.kind === 'video' && e.banner) url(e.banner)
    if (e.kind === 'gallery')
      for (const item of e.items) {
        url(item.url)
        url(item.imageUrl)
        if (!item.title.trim()) throw Error('Name each gallery item')
      }
    if (e.kind === 'post') {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(e.publishedAt) ||
        new Date(e.publishedAt).toISOString().slice(0, 10) !== e.publishedAt
      )
        throw Error('Choose a valid calendar date')
      if (e.cover) url(e.cover)
      for (const b of e.blocks) {
        if ('url' in b) url(b.url)
        if (b.type === 'gallery' && !galleries.has(b.id))
          throw Error('Publish the referenced gallery first, or remove its placement: ' + b.id)
        if (b.type === 'tweet' && !/^\d+$/.test(b.id)) throw Error('Check the tweet ID')
        if (b.type === 'youtube' && !/^[\w-]{6,64}$/.test(b.id)) throw Error('Check the YouTube ID')
        if (b.type === 'comparison' && (!b.before || !b.after))
          throw Error('Complete both sides of the comparison')
      }
    }
  }
}

export function nextRelease(live: Release, entry: Entry, remove: boolean): Release {
  if (entry.kind === 'profile' && remove) throw Error('The site profile must stay published')
  const previous = live.entries.find((e) => e.key === entry.key)
  const entries = live.entries.filter((e) => e.key !== entry.key)
  if (!remove) entries.splice(previous ? live.entries.indexOf(previous) : 0, 0, entry)
  validateRelease(entries)
  const aliases = { ...live.aliases }
  if (previous?.kind === 'post' && entry.kind === 'post' && previous.slug !== entry.slug)
    aliases[previous.slug] = entry.key
  for (const e of entries) if (e.kind === 'post') delete aliases[e.slug]
  return { id: crypto.randomUUID(), entries, aliases, media: mediaKeys(entries) }
}
