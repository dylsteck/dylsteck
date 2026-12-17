import Comparison from '../comparison'
import Gallery from '../gallery'
import { allGalleryItems } from '../gallery/items'
import Cast from '../cast'
import Tweet from '../tweet'
import YouTube from '../youtube'
import { blockField } from '../../content/registry'
import type { Block } from '../../content/types'

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function inline(value: string) {
  return value
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2" />')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
}

function markdownHtml(source: string) {
  return escapeHtml(source)
    .split(/\n{2,}/)
    .map((block) => {
      if (block.startsWith('### ')) return `<h3>${inline(block.slice(4))}</h3>`
      if (block.startsWith('## ')) return `<h2>${inline(block.slice(3))}</h2>`
      if (block.startsWith('# ')) return `<h1>${inline(block.slice(2))}</h1>`
      const image = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(block.trim())
      if (image) return `<img alt="${image[1]}" src="${image[2]}" />`
      return `<p>${inline(block).replace(/\n/g, '<br />')}</p>`
    })
    .join('')
}

export default function BlockPreview({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-4">
      {blocks.map((block, index) => {
        if (block.type === 'markdown') {
          if (!block.source.trim()) return null
          return (
            <div
              key={index}
              className="prose text-sm"
              dangerouslySetInnerHTML={{ __html: markdownHtml(block.source) }}
            />
          )
        }
        if (block.type === 'image') {
          if (!block.url) return <p key={index} className="text-sm text-neutral-500">Image</p>
          return <img key={index} src={block.url} alt={block.alt} className="my-2 rounded-lg" />
        }
        if (block.type === 'tweet') {
          return blockField(block, 'id') ? <Tweet key={index} id={blockField(block, 'id')} /> : <p key={index} className="text-sm text-neutral-500">Tweet</p>
        }
        if (block.type === 'cast') {
          return blockField(block, 'url') ? <Cast key={index} url={blockField(block, 'url')} /> : <p key={index} className="text-sm text-neutral-500">Cast</p>
        }
        if (block.type === 'gallery') {
          const id = blockField(block, 'id')
          const gallery = allGalleryItems.find((item) => item.id === id)
          if (!gallery) {
            return <p key={index} className="text-sm text-neutral-500">No gallery matches that id.</p>
          }
          return <Gallery key={index} id={id} />
        }
        if (block.type === 'youtube') return <YouTube key={index} id={blockField(block, 'id')} />
        if (block.type === 'comparison') {
          return (
            <Comparison
              key={index}
              before={block.before}
              after={block.after}
              beforeLabel={block.beforeLabel}
              afterLabel={block.afterLabel}
            />
          )
        }
        return null
      })}
    </div>
  )
}
