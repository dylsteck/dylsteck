import {
  AtSign,
  Columns2,
  Film,
  ImageIcon,
  Images,
  List,
  MessageCircle,
  Play,
  Type,
  type LucideIcon,
} from 'lucide-react'
import type { Part } from '@dylsteck/content/model'

type Component = {
  name: string
  description: string
  icon: LucideIcon
  block: Part
}

// Presets can share a stored type. Each insertion gets a fresh copy in Body.
export const components: Component[] = [
  {
    name: 'Text',
    description: 'Paragraphs, headings and quotes',
    icon: Type,
    block: { type: 'markdown', source: '' },
  },
  {
    name: 'Image',
    description: 'Photo with a caption and alt text',
    icon: ImageIcon,
    block: { type: 'image', url: '', alt: '' },
  },
  {
    name: 'Tweet',
    description: 'Embed an X or Twitter post by URL or ID',
    icon: AtSign,
    block: { type: 'tweet', id: '' },
  },
  {
    name: 'Cast',
    description: 'Embed a Farcaster post by URL',
    icon: MessageCircle,
    block: { type: 'cast', url: '' },
  },
  {
    name: 'YouTube',
    description: 'Embed a video by URL or ID',
    icon: Play,
    block: { type: 'youtube', id: '' },
  },
  {
    name: 'Video',
    description: 'Play a direct video file URL',
    icon: Film,
    block: { type: 'clip', url: '' },
  },
  {
    name: 'Gallery',
    description: 'Filterable grid of images and links',
    icon: Images,
    block: { type: 'gallery', id: '' },
  },
  {
    name: 'Recap list',
    description: 'Yearly picks in gallery order, with links and categories',
    icon: List,
    block: { type: 'gallery', id: '', layout: 'list' },
  },
  {
    name: 'Comparison',
    description: 'Two columns of before and after text',
    icon: Columns2,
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
