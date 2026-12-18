import type { Part } from '@dylsteck/content/model'

export type Component = {
  name: string
  description: string
  block: Part
}

// Presets can share a stored type. Each insertion gets a fresh copy in Body.
export const components: Component[] = [
  {
    name: 'Text',
    description: 'Paragraphs, headings and quotes',
    block: { type: 'markdown', source: '' },
  },
  {
    name: 'Image',
    description: 'Photo with a caption and alt text',
    block: { type: 'image', url: '', alt: '' },
  },
  {
    name: 'Tweet',
    description: 'Embed an X or Twitter post by URL or ID',
    block: { type: 'tweet', id: '' },
  },
  {
    name: 'Cast',
    description: 'Embed a Farcaster post by URL',
    block: { type: 'cast', url: '' },
  },
  {
    name: 'YouTube',
    description: 'Embed a video by URL or ID',
    block: { type: 'youtube', id: '' },
  },
  {
    name: 'Video',
    description: 'Play a direct video file URL',
    block: { type: 'clip', url: '' },
  },
  {
    name: 'Gallery',
    description: 'Filterable grid of images and links',
    block: { type: 'gallery', id: '' },
  },
  {
    name: 'Recap list',
    description: 'Yearly picks in gallery order, with links and categories',
    block: { type: 'gallery', id: '', layout: 'list' },
  },
  {
    name: 'Comparison',
    description: 'Two columns of before and after text',
    block: {
      type: 'comparison',
      before: '',
      after: '',
      beforeLabel: 'Before',
      afterLabel: 'After',
    },
  },
]

export function componentName(block: Part) {
  return (
    components.find(
      ({ block: preset }) =>
        preset.type === block.type &&
        (preset.type !== 'gallery' || (block.type === 'gallery' && preset.layout === block.layout)),
    )?.name ?? block.type
  )
}

export function findComponents(query: string) {
  const filter = query.trim().toLowerCase()
  return components.filter(({ name, description }) =>
    (name + ' ' + description).toLowerCase().includes(filter),
  )
}
