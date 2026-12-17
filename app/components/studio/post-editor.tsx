import { useRef, useState } from 'react'
import { allGalleryItems } from '../gallery/items'
import BlockPreview from './preview'
import { validatePost } from '../../content/document'
import {
  blockField,
  blockRegistry,
  createBlock,
  setBlockField,
} from '../../content/registry'
import type { Block, BlockType, PostMetadata } from '../../content/types'

const inputClass =
  'w-full rounded-md border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-neutral-400 dark:border-neutral-800'

type EditableBlock = Block & { _key: string }

async function studioRequest(body: unknown) {
  const response = await fetch('/api/studio', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) throw new Error(data.error || 'Save failed')
}

function isSpacer(block: EditableBlock) {
  // Newlines that sit between blocks are separators. An empty text block the
  // author just added has no characters yet and still needs a field.
  return block.type === 'markdown' && block.source.length > 0 && block.source.trim() === ''
}

export default function PostEditor({
  originalId,
  metadata,
  blocks,
  frontmatterRaw,
}: {
  originalId: string
  metadata: PostMetadata
  blocks: Block[]
  frontmatterRaw: string
}) {
  const keyRef = useRef(0)
  const [title, setTitle] = useState(metadata.title)
  const [slug, setSlug] = useState(originalId)
  const [publishedAt, setPublishedAt] = useState(metadata.publishedAt)
  const [summary, setSummary] = useState(metadata.summary)
  const [cover, setCover] = useState(metadata.cover ?? '')
  const [status, setStatus] = useState<'draft' | 'published'>(
    metadata.status === 'draft' ? 'draft' : 'published',
  )
  const [draftBlocks, setDraftBlocks] = useState<EditableBlock[]>(() =>
    blocks.map((block, index) => ({ ...block, _key: `b${index}` })),
  )
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const meta: PostMetadata = {
    title,
    publishedAt,
    summary,
    cover: cover.trim() || undefined,
    image: metadata.image,
    status,
  }

  function patch(key: string, field: string, value: string) {
    setDraftBlocks((current) =>
      current.map((block) =>
        block._key === key ? { ...setBlockField(block, field, value), _key: key } : block,
      ),
    )
  }

  function move(key: string, direction: -1 | 1) {
    setDraftBlocks((current) => {
      const visible = current
        .map((block, index) => ({ block, index }))
        .filter(({ block }) => !isSpacer(block))
      const position = visible.findIndex((item) => item.block._key === key)
      const target = visible[position + direction]
      if (!target || position < 0) return current
      const next = [...current]
      const from = visible[position].index
      const [item] = next.splice(from, 1)
      const insertAt = from < target.index ? target.index - 1 : target.index
      next.splice(insertAt, 0, item)
      return next
    })
  }

  function remove(key: string) {
    setDraftBlocks((current) => current.filter((block) => block._key !== key))
  }

  function insert(type: BlockType) {
    const _key = `n${keyRef.current++}`
    setDraftBlocks((current) => {
      const next = [...current]
      const last = next[next.length - 1]
      const needsGap = !(last?.type === 'markdown' && last.source.endsWith('\n\n'))
      if (needsGap) {
        next.push({ type: 'markdown', source: '\n\n', _key: `s${_key}` })
      }
      next.push({ ...createBlock(type), _key })
      return next
    })
  }

  async function save() {
    const payloadBlocks = draftBlocks.map(({ _key, ...block }) => block)
    const error = validatePost(meta, payloadBlocks)
    if (error) {
      setMessage(error)
      return
    }
    setSaving(true)
    setMessage('')
    try {
      await studioRequest({
        action: 'save-post',
        originalId,
        id: slug,
        meta,
        blocks: payloadBlocks,
        frontmatterRaw,
      })
      window.location.assign(`/studio/post/${slug}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed')
      setSaving(false)
    }
  }

  async function removePost() {
    if (!confirm(`Delete the draft “${title}”?`)) return
    setSaving(true)
    try {
      await studioRequest({ action: 'delete-post', id: originalId })
      window.location.assign('/studio')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Delete failed')
      setSaving(false)
    }
  }

  const visible = draftBlocks.filter((block) => !isSpacer(block))

  return (
    <div className="grid lg:grid-cols-2">
      <div className="border-neutral-200 px-5 py-6 lg:border-r dark:border-neutral-800">
        <div className="mb-6 flex items-center justify-between gap-3">
          <p className="text-xs text-neutral-500">Post</p>
          <a href={`/blog/${originalId}`} className="text-xs text-neutral-500 underline">
            Open on site
          </a>
        </div>
        <div className="flex flex-col gap-3">
          <label className="text-xs text-neutral-500">
            Title
            <input className={`${inputClass} mt-1`} value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="text-xs text-neutral-500">
            Slug
            <input className={`${inputClass} mt-1 font-mono`} value={slug} onChange={(event) => setSlug(event.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-neutral-500">
              Date
              <input className={`${inputClass} mt-1`} value={publishedAt} onChange={(event) => setPublishedAt(event.target.value)} />
            </label>
            <label className="text-xs text-neutral-500">
              Status
              <select
                className={`${inputClass} mt-1`}
                value={status}
                onChange={(event) => setStatus(event.target.value === 'draft' ? 'draft' : 'published')}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </label>
          </div>
          <label className="text-xs text-neutral-500">
            Summary
            <textarea className={`${inputClass} mt-1`} rows={3} value={summary} onChange={(event) => setSummary(event.target.value)} />
          </label>
          <label className="text-xs text-neutral-500">
            Cover image URL
            <input className={`${inputClass} mt-1`} value={cover} onChange={(event) => setCover(event.target.value)} />
          </label>
        </div>

        <div className="mt-8 flex flex-col gap-4">
          {visible.map((block) => {
            const spec = blockRegistry.find((item) => item.type === block.type)
            const gallery = block.type === 'gallery'
              ? allGalleryItems.find((item) => item.id === blockField(block, 'id'))
              : null
            return (
              <div key={block._key} className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-800">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs text-neutral-500">{spec?.label}</p>
                  <div className="flex gap-3 text-xs text-neutral-500">
                    <button type="button" onClick={() => move(block._key, -1)}>Up</button>
                    <button type="button" onClick={() => move(block._key, 1)}>Down</button>
                    <button type="button" onClick={() => remove(block._key)}>Remove</button>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {spec?.fields.map((field) =>
                    field.multiline ? (
                      <textarea
                        key={field.key}
                        className={`${inputClass} min-h-32 font-mono text-[13px]`}
                        placeholder={block.type === 'markdown' ? 'Write…' : ''}
                        value={blockField(block, field.key)}
                        onChange={(event) => patch(block._key, field.key, event.target.value)}
                      />
                    ) : (
                      <label key={field.key} className="text-xs text-neutral-500">
                        {field.label}
                        <input
                          className={`${inputClass} mt-1`}
                          value={blockField(block, field.key)}
                          onChange={(event) => patch(block._key, field.key, event.target.value)}
                        />
                      </label>
                    ),
                  )}
                </div>
                {block.type === 'gallery' && (
                  <p className="mt-2 text-xs text-neutral-500">
                    {gallery
                      ? `${gallery.name} · ${gallery.items.length} items`
                      : 'No gallery uses this id. Galleries still live in the catalog.'}
                  </p>
                )}
              </div>
            )
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {blockRegistry.map((spec) => (
            <button
              key={spec.type}
              type="button"
              className="rounded-full border border-neutral-200 px-3 py-1 text-xs text-neutral-600 hover:border-neutral-400 dark:border-neutral-800 dark:text-neutral-300"
              onClick={() => insert(spec.type)}
            >
              {spec.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-5 text-neutral-500">
          A new element is a component plus a row in the block registry. The form above is built from that list.
        </p>

        <div className="mt-6 flex items-center gap-4">
          <button
            type="button"
            disabled={!import.meta.env.DEV || saving}
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-black"
            onClick={save}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          {metadata.status === 'draft' && (
            <button type="button" className="text-xs text-neutral-500" onClick={removePost} disabled={saving}>
              Delete draft
            </button>
          )}
          {message && <p className="text-xs text-neutral-500">{message}</p>}
        </div>
      </div>
      <div className="px-5 py-6">
        <p className="mb-4 text-xs text-neutral-500">Preview</p>
        <h1 className="mb-2 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mb-6 text-sm text-neutral-500">{summary}</p>
        <BlockPreview blocks={draftBlocks} />
      </div>
    </div>
  )
}
