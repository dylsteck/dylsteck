import { blockField, blockRegistry, blockSpec } from './registry.ts'
import type { Block } from './types'

const TOKEN =
  /<(Tweet|Cast|Gallery|YouTube|Comparison)\s+([^>]*?)\/>|^!\[([^\]]*)\]\(([^)\n]+)\)[ \t]*$/gm

function readAttrs(source: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  for (const match of source.matchAll(/([A-Za-z]+)=\"([^\"]*)\"/g)) {
    attrs[match[1]] = match[2]
  }
  return attrs
}

function blockFromTag(tag: string, attrSource: string, raw: string): Block | null {
  const spec = blockRegistry.find((item) => item.tag === tag)
  if (!spec) return null
  const attrs = readAttrs(attrSource)
  for (const field of spec.fields) {
    if (field.required && !attrs[field.key]) return null
  }
  const block: Record<string, unknown> = { type: spec.type, raw }
  for (const field of spec.fields) {
    block[field.key] = attrs[field.key] ?? ''
  }
  return block as Block
}

function sameFields(a: Block, b: Block): boolean {
  if (a.type !== b.type) return false
  const spec = blockSpec(a.type)
  return spec.fields.every((field) => blockField(a, field.key) === blockField(b, field.key))
}

function rawStillMatches(block: Block): boolean {
  if (!('raw' in block) || !block.raw) return false
  const parsed = parseBlocks(block.raw)
  return parsed.length === 1 && sameFields(parsed[0], block)
}

function canonicalBlock(block: Block): string {
  if (block.type === 'markdown') return block.source
  if (block.type === 'image') return `![${block.alt}](${block.url})`
  const spec = blockSpec(block.type)
  if (!spec.tag) return ''
  const attrs = spec.fields
    .filter((field) => blockField(block, field.key) !== '')
    .map((field) => `${field.key}="${blockField(block, field.key)}"`)
    .join(' ')
  return `<${spec.tag}${attrs ? ` ${attrs}` : ''} />`
}

export function parseBlocks(content: string): Block[] {
  const blocks: Block[] = []
  let last = 0
  for (const match of content.matchAll(TOKEN)) {
    const index = match.index ?? 0
    const before = content.slice(last, index)
    if (before) blocks.push({ type: 'markdown', source: before })
    const raw = match[0]
    const block = match[1]
      ? blockFromTag(match[1], match[2] ?? '', raw)
      : ({
          type: 'image',
          alt: match[3] ?? '',
          url: match[4] ?? '',
          raw,
        } as Block)
    blocks.push(block ?? { type: 'markdown', source: raw })
    last = index + raw.length
  }
  const rest = content.slice(last)
  if (rest) blocks.push({ type: 'markdown', source: rest })
  return blocks
}

export function serializeBlocks(blocks: Block[]): string {
  return blocks
    .map((block) => (rawStillMatches(block) && 'raw' in block && block.raw ? block.raw : canonicalBlock(block)))
    .join('')
}

function attributeError(value: string, label: string): string | null {
  if (value.includes('"') || value.includes('\n') || value.includes('<')) {
    return `${label} needs to stay on one line, without quotes`
  }
  return null
}

export function validateBlock(block: Block): string | null {
  const spec = blockSpec(block.type)
  for (const field of spec.fields) {
    const value = blockField(block, field.key)
    if (field.required && !value.trim()) return `${spec.label} needs ${field.label.toLowerCase()}`
    if (block.type !== 'markdown' && block.type !== 'image') {
      const error = attributeError(value, `${spec.label} ${field.label.toLowerCase()}`)
      if (error) return error
    }
  }
  if (block.type === 'image') {
    if (block.alt.includes(']') || block.alt.includes('\n')) return 'Alt text cannot include brackets'
    if (/[\s)]/.test(block.url)) return 'Image URL cannot include spaces'
  }
  return null
}
