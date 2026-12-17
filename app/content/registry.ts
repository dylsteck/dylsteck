import type { Block, BlockType } from './types'

export type BlockField = {
  key: string
  label: string
  multiline?: boolean
  required?: boolean
}

export type BlockSpec = {
  type: BlockType
  label: string
  /** MDX tag this block serializes to. Images stay markdown. */
  tag?: string
  fields: BlockField[]
}

/**
 * The studio builds its forms from this list.
 * A new element also needs a branch in `canonicalBlock` (via these fields)
 * and a component on the MDX map in `app/components/mdx.tsx`.
 */
export const blockRegistry: BlockSpec[] = [
  {
    type: 'markdown',
    label: 'Text',
    fields: [{ key: 'source', label: 'Text', multiline: true }],
  },
  {
    type: 'image',
    label: 'Image',
    fields: [
      { key: 'url', label: 'Image URL', required: true },
      { key: 'alt', label: 'Alt text' },
    ],
  },
  {
    type: 'tweet',
    label: 'Tweet',
    tag: 'Tweet',
    fields: [{ key: 'id', label: 'Tweet id', required: true }],
  },
  {
    type: 'cast',
    label: 'Cast',
    tag: 'Cast',
    fields: [{ key: 'url', label: 'Cast URL', required: true }],
  },
  {
    type: 'gallery',
    label: 'Gallery',
    tag: 'Gallery',
    fields: [{ key: 'id', label: 'Gallery id', required: true }],
  },
  {
    type: 'youtube',
    label: 'YouTube',
    tag: 'YouTube',
    fields: [{ key: 'id', label: 'YouTube id', required: true }],
  },
  {
    type: 'comparison',
    label: 'Comparison',
    tag: 'Comparison',
    fields: [
      { key: 'beforeLabel', label: 'Left label' },
      { key: 'before', label: 'Left', required: true },
      { key: 'afterLabel', label: 'Right label' },
      { key: 'after', label: 'Right', required: true },
    ],
  },
]

export function blockSpec(type: BlockType): BlockSpec {
  const spec = blockRegistry.find((item) => item.type === type)
  if (!spec) throw new Error(`Unknown block: ${type}`)
  return spec
}

export function blockField(block: Block, key: string): string {
  const value = (block as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : ''
}

export function setBlockField(block: Block, key: string, value: string): Block {
  const next: Record<string, unknown> = { ...block, [key]: value }
  delete next.raw
  return next as Block
}

export function createBlock(type: BlockType): Block {
  const spec = blockSpec(type)
  const block: Record<string, unknown> = { type }
  for (const field of spec.fields) {
    block[field.key] = ''
  }
  return block as Block
}
