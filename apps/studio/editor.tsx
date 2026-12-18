import { components, componentName } from './components'
import { slots, instantiate } from './patterns'
import { useState, useEffect, useRef } from 'react'
import { BubbleMenu } from '@tiptap/react/menus'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import Image from '@tiptap/extension-image'
import {
  Search,
  X,
  Blocks,
  ChevronLeft,
  Bold,
  Italic,
  Link2,
  List,
  Heading2,
  Heading3,
  Quote,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Copy,
  Upload,
} from 'lucide-react'
import type { Entry, Part, Collection } from '@dylsteck/content/model'
import { ContentBlock } from '@dylsteck/ui/content'
import { GalleryItemType } from '@dylsteck/content/media'

export function embed(value: string): Part | undefined {
  const v = value.trim()
  const tweet = v.match(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/[^/]+\/status\/(\d+)/)
  if (tweet) return { type: 'tweet', id: tweet[1] }
  if (/^https:\/\/(?:www\.)?(?:warpcast\.com|farcaster\.xyz)\//.test(v))
    return { type: 'cast', url: v }
  const yt = v.match(
    /^https?:\/\/(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]+)/,
  )
  if (yt) return { type: 'youtube', id: yt[1] }
}

type TextProps = {
  value: string
  change: (v: string) => void
  insert: (parts: Part[]) => void
  menu: (before: string, after: string) => void
}
function RichText(props: TextProps) {
  const latest = useRef(props)
  latest.current = props
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ trailingNode: false, link: { openOnClick: false } }),
      Image.configure({ inline: true }),
      Markdown,
    ],
    content: props.value,
    contentType: 'markdown',
    editorProps: {
      handleKeyDown(view, event) {
        if (event.key === '/' && !view.state.selection.$from.parent.textContent) {
          if (!editor?.markdown) return false
          const { from, to } = view.state.selection
          latest.current.menu(
            editor.markdown.serialize(view.state.doc.cut(0, from).toJSON()).trim(),
            editor.markdown.serialize(view.state.doc.cut(to).toJSON()).trim(),
          )
          return true
        }
        return false
      },
      handlePaste(view, event) {
        const block = embed(event.clipboardData?.getData('text/plain') || '')
        if (!block) return false
        const { from, to } = view.state.selection
        if (!editor?.markdown) return false
        const parts: Part[] = []
        const before = editor.markdown.serialize(view.state.doc.cut(0, from).toJSON()).trim()
        const after = editor.markdown.serialize(view.state.doc.cut(to).toJSON()).trim()
        if (before) parts.push({ type: 'markdown', source: before })
        parts.push(block, { type: 'markdown', source: after })
        latest.current.insert(parts)
        return true
      },
    },
    // Registering editor plugins can emit a transaction before any typing.
    onUpdate: ({ editor, transaction }) => {
      if (transaction.docChanged) latest.current.change(editor.getMarkdown())
    },
  })
  if (!editor) return null
  const run = () => editor.chain().focus()
  return (
    <div className="rich">
      <BubbleMenu
        editor={editor}
        className="tools"
        updateDelay={50}
        options={{ placement: 'top', offset: 8 }}
        appendTo={() => document.querySelector<HTMLElement>('.studio')!}
        onMouseDown={(e) => e.preventDefault()}
      >
        <button title="Bold" onClick={() => run().toggleBold().run()}>
          <Bold />
        </button>
        <button title="Italic" onClick={() => run().toggleItalic().run()}>
          <Italic />
        </button>
        <button
          title="Link"
          onClick={() => {
            const href = prompt('Link URL', editor.getAttributes('link').href || 'https://')
            if (href === '') run().unsetLink().run()
            else if (href) run().extendMarkRange('link').setLink({ href }).run()
          }}
        >
          <Link2 />
        </button>
        <button title="Heading 2" onClick={() => run().toggleHeading({ level: 2 }).run()}>
          <Heading2 />
        </button>
        <button title="Heading 3" onClick={() => run().toggleHeading({ level: 3 }).run()}>
          <Heading3 />
        </button>
        <button title="List" onClick={() => run().toggleBulletList().run()}>
          <List />
        </button>
        <button title="Quote" onClick={() => run().toggleBlockquote().run()}>
          <Quote />
        </button>
      </BubbleMenu>
      <EditorContent editor={editor} />
    </div>
  )
}

export function Field({
  label,
  value,
  onChange,
  long = false,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  long?: boolean
  type?: string
}) {
  return (
    <label className="field">
      {label}
      {long ? (
        <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}
export type Assets = { media: string[]; upload: (file: File) => Promise<string> }
export function Picture({
  value,
  onChange,
  assets,
  label = 'Image',
}: {
  value: string
  onChange: (v: string) => void
  assets: Assets
  label?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div
      className="picture"
      onDragOver={(e) => e.preventDefault()}
      onDrop={async (e) => {
        e.preventDefault()
        e.stopPropagation()
        const f = e.dataTransfer.files[0]
        if (f) onChange(await assets.upload(f))
      }}
    >
      <Field label={label} value={value} onChange={onChange} />
      <div className="row">
        <label className="upload">
          <Upload /> Upload
          <input
            hidden
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (f) onChange(await assets.upload(f))
            }}
          />
        </label>
        <button onClick={() => setShow(!show)}>Media ({assets.media.length})</button>
      </div>
      {show && (
        <div className="media">
          {assets.media.length === 0
            ? 'No uploads yet'
            : assets.media.map((url) => (
                <button
                  key={url}
                  onClick={() => {
                    onChange(url)
                    setShow(false)
                  }}
                >
                  <img src={url} alt="Select upload" />
                </button>
              ))}
        </div>
      )}
    </div>
  )
}
export const source = (url: string) =>
  url.startsWith('/') && !url.startsWith('/media/') ? 'https://dylansteck.com' + url : url

function BlockPicker({
  patterns,
  insert,
  close,
}: {
  patterns: Entry[]
  insert: (parts: Part[]) => void
  close: () => void
}) {
  const [pattern, setPattern] = useState<Extract<Entry, { kind: 'pattern' }> | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const items = [
    ...components.map(({ name, description, icon, block }) => ({
      name,
      description,
      icon,
      pick: () => insert([block]),
    })),
    ...patterns
      .filter((p) => p.kind === 'pattern')
      .map((p) => ({
        name: p.title,
        description:
          'Template · ' + p.blocks.length + (p.blocks.length === 1 ? ' block' : ' blocks'),
        icon: Blocks,
        pick: () => (slots(p.blocks).length ? setPattern(p) : insert(p.blocks)),
      })),
  ].filter((item) =>
    (item.name + ' ' + item.description).toLowerCase().includes(query.toLowerCase().trim()),
  )
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    dialog.current?.querySelector('input')?.focus()
  }, [pattern])
  useEffect(() => {
    dialog.current?.querySelector('.current')?.scrollIntoView({ block: 'nearest' })
  }, [index])
  return (
    <dialog
      ref={dialog}
      aria-label="Component library"
      className="picker"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div>
        {pattern ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              insert(instantiate(pattern.blocks, values))
            }}
          >
            <div className="row">
              <button type="button" title="Back" onClick={() => setPattern(null)}>
                <ChevronLeft />
              </button>
              <strong>{pattern.title}</strong>
            </div>
            {slots(pattern.blocks).map((name) => (
              <Field
                key={name}
                label={name}
                value={values[name] ?? ''}
                onChange={(value) => setValues({ ...values, [name]: value })}
              />
            ))}
            <button
              className="primary"
              disabled={slots(pattern.blocks).some((name) => !values[name])}
            >
              Insert template
            </button>
          </form>
        ) : (
          <>
            <div className="search">
              <Search />
              <input
                aria-label="Search components and templates"
                placeholder="Search components and templates"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setIndex(0)
                }}
                onKeyDown={(e) => {
                  if (!items.length) return
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    items[index]?.pick()
                  }
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault()
                    setIndex(
                      (index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length,
                    )
                  }
                }}
              />
              <button title="Close" onClick={close}>
                <X />
              </button>
            </div>
            <div className="choices">
              {!items.length && <div className="empty">No matching components or templates</div>}
              {items.map(({ name, description, icon: Icon, pick }, i) => (
                <button
                  key={name + i}
                  className={i === index ? 'current' : ''}
                  onClick={pick}
                  onMouseMove={() => setIndex(i)}
                >
                  <Icon />
                  <span>
                    {name}
                    <small>{description}</small>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
function move<T>(list: T[], from: number, to: number) {
  const copy = list.slice()
  if (from < 0 || to < 0 || to >= list.length) return list
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy
}
function Actions({
  index,
  length,
  reorder,
  remove,
  duplicate,
}: {
  index: number
  length: number
  reorder: (i: number) => void
  remove: () => void
  duplicate?: () => void
}) {
  return (
    <div className="row actions">
      <button disabled={index === 0} title="Move up" onClick={() => reorder(index - 1)}>
        <ArrowUp />
      </button>
      <button disabled={index === length - 1} title="Move down" onClick={() => reorder(index + 1)}>
        <ArrowDown />
      </button>
      {duplicate && (
        <button title="Duplicate" onClick={duplicate}>
          <Copy />
        </button>
      )}
      <button title="Remove" onClick={remove}>
        <Trash2 />
      </button>
    </div>
  )
}

type BodyProps = {
  addButton: React.RefObject<HTMLButtonElement | null>
  blocks: Part[]
  change: (blocks: Part[]) => void
  galleries: Collection[]
  patterns: Entry[]
  assets: Assets
  open: (key: string) => void
  savePattern: (name: string, blocks: Part[]) => void
}
export function Body({
  addButton,
  blocks,
  change,
  galleries,
  patterns,
  assets,
  open,
  savePattern,
}: BodyProps) {
  const [active, select] = useState(-1)
  const [menu, setMenu] = useState<number | null>(null)
  const split = useRef<{ before: string; after: string } | null>(null)
  const [name, setName] = useState('')
  const [range, setRange] = useState(1)
  const drag = useRef(-1)
  const [generation, bump] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (active < 0) return
    const el = ref.current?.querySelector<HTMLElement>('.inspector')
    if (!el) return
    const bounds = el.getBoundingClientRect()
    if (bounds.bottom > innerHeight || bounds.top < 64)
      el.scrollIntoView({
        block: 'center',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
  }, [active])
  function replace(next: Part[], at: number) {
    change(next)
    bump((g) => g + 1)
    select(at)
    setRange(1)
    setMenu(null)
  }
  function insert(at: number, parts: Part[]) {
    const tail = blocks.slice(at)
    if (split.current) {
      const { before, after } = split.current
      split.current = null
      tail.splice(0, 1, ...(after ? [{ type: 'markdown' as const, source: after }] : []))
      const head = blocks.slice(0, at)
      if (before) {
        head.push({ type: 'markdown', source: before })
        at++
      }
      replace([...head, ...structuredClone(parts), ...tail], at)
    } else replace([...blocks.slice(0, at), ...structuredClone(parts), ...tail], at)
    requestAnimationFrame(() => {
      const el = ref.current?.querySelectorAll<HTMLElement>('.piece')[at]
      el?.scrollIntoView({ block: 'center' })
      el?.querySelector<HTMLElement>('.tiptap')?.focus()
    })
  }
  return (
    <div ref={ref}>
      {menu !== null && (
        <BlockPicker
          patterns={patterns}
          insert={(parts) => insert(menu, parts)}
          close={() => {
            split.current = null
            setMenu(null)
          }}
        />
      )}
      {blocks.map((b, i) => {
        const patch = (fields: Partial<Part>) =>
          change(blocks.map((part, n) => (n === i ? ({ ...part, ...fields } as Part) : part)))
        const reorder = (to: number) => replace(move(blocks, i, to), to)
        const selected = active === i
        return (
          <div key={generation + '-' + i}>
            <div
              className={'piece ' + (selected ? 'selected' : '')}
              onKeyDown={(e) => {
                if (e.key === 'Escape') select(-1)
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={async (e) => {
                e.preventDefault()
                e.stopPropagation()
                const file = e.dataTransfer.files[0]
                if (file)
                  insert(i + 1, [{ type: 'image', url: await assets.upload(file), alt: '' }])
                else if (drag.current >= 0) replace(move(blocks, drag.current, i), i)
              }}
            >
              <div className="gutter">
                <button title="Insert above" onClick={() => setMenu(i)}>
                  <Plus />
                </button>
                <button
                  draggable
                  aria-expanded={selected}
                  onClick={() => select(selected ? -1 : i)}
                  onDragStart={(e) => {
                    drag.current = i
                    e.dataTransfer.setData('text/plain', String(i))
                  }}
                  onDragEnd={() => (drag.current = -1)}
                  title="Block options · drag to reorder"
                >
                  <GripVertical />
                </button>
              </div>
              {b.type === 'markdown' ? (
                <RichText
                  value={b.source}
                  change={(source) => patch({ source })}
                  insert={(parts) =>
                    replace(
                      [...blocks.slice(0, i), ...parts, ...blocks.slice(i + 1)],
                      i + parts.length - 2,
                    )
                  }
                  menu={(before, after) => {
                    split.current = { before, after }
                    setMenu(i)
                  }}
                />
              ) : (
                <div
                  className="graphic"
                  role="button"
                  aria-label={'Edit ' + b.type}
                  aria-expanded={selected}
                  tabIndex={0}
                  onClick={() => select(selected ? -1 : i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      select(selected ? -1 : i)
                    }
                  }}
                >
                  <ContentBlock block={b} galleries={galleries} />
                </div>
              )}
              {selected && (
                <div className="inspector" onClick={(e) => e.stopPropagation()}>
                  <div className="row between">
                    <strong>{componentName(b)}</strong>
                    <Actions
                      index={i}
                      length={blocks.length}
                      reorder={reorder}
                      duplicate={() => insert(i + 1, [b])}
                      remove={() =>
                        replace(
                          blocks.filter((_, n) => n !== i),
                          -1,
                        )
                      }
                    />
                  </div>
                  {b.type === 'image' && (
                    <>
                      <Picture value={b.url} onChange={(url) => patch({ url })} assets={assets} />
                      <Field label="Alt text" value={b.alt} onChange={(alt) => patch({ alt })} />
                      <Field
                        label="Caption"
                        value={b.caption || ''}
                        onChange={(caption) => patch({ caption })}
                      />
                      <label className="field">
                        Width · {b.width ?? 100}%
                        <input
                          type="range"
                          min="15"
                          max="100"
                          value={b.width ?? 100}
                          onChange={(e) => patch({ width: Number(e.target.value) })}
                        />
                      </label>
                    </>
                  )}
                  {b.type === 'gallery' && (
                    <>
                      <label className="field">
                        Layout
                        <select
                          value={b.layout ?? 'grid'}
                          onChange={(e) =>
                            patch({ layout: e.target.value === 'list' ? 'list' : undefined })
                          }
                        >
                          <option value="grid">Gallery</option>
                          <option value="list">Recap list</option>
                        </select>
                      </label>
                      <select
                        aria-label="Choose gallery"
                        value={b.id}
                        onChange={(e) => patch({ id: e.target.value })}
                      >
                        <option value="">Choose gallery</option>
                        {galleries.map((g) => (
                          <option key={g.key} value={g.key}>
                            {g.title}
                          </option>
                        ))}
                      </select>
                      {b.id && <button onClick={() => open(b.id)}>Edit gallery ↗</button>}
                    </>
                  )}
                  {(b.type === 'cast' || b.type === 'clip') && (
                    <Field label="URL" value={b.url} onChange={(url) => patch({ url })} />
                  )}
                  {(b.type === 'tweet' || b.type === 'youtube') && (
                    <Field
                      label="URL or ID"
                      value={b.id}
                      onChange={(v) => {
                        const p = embed(v)
                        patch({ id: p?.type === b.type ? p.id : v })
                      }}
                    />
                  )}
                  {b.type === 'comparison' &&
                    (['beforeLabel', 'before', 'afterLabel', 'after'] as const).map((k) => (
                      <Field
                        key={k}
                        label={
                          {
                            beforeLabel: 'Left heading',
                            before: 'Left text',
                            afterLabel: 'Right heading',
                            after: 'Right text',
                          }[k]
                        }
                        long={!k.includes('Label')}
                        value={b[k]}
                        onChange={(v) => patch({ [k]: v })}
                      />
                    ))}
                  <div className="row between">
                    <button onClick={() => setMenu(i + 1)}>+ Insert below</button>
                    <button onClick={() => select(-1)}>Done</button>
                  </div>
                  <details>
                    <summary>Save as template</summary>
                    <Field label="Template name" value={name} onChange={setName} />
                    <label>
                      Blocks from here{' '}
                      <input
                        type="number"
                        min={1}
                        max={blocks.length - i}
                        value={range}
                        onChange={(e) => setRange(Number(e.target.value))}
                      />
                    </label>
                    <button
                      className="primary"
                      disabled={!name.trim() || range < 1 || range > blocks.length - i}
                      onClick={() => {
                        savePattern(name.trim(), blocks.slice(i, i + range))
                        setName('')
                        select(-1)
                      }}
                    >
                      Save
                    </button>
                  </details>
                </div>
              )}
            </div>
          </div>
        )
      })}
      <button ref={addButton} className="add" onClick={() => setMenu(blocks.length)}>
        <Plus /> Add component
      </button>
    </div>
  )
}

export function GalleryEditor({
  entry,
  change,
  assets,
}: {
  entry: Collection
  change: (g: Collection) => void
  assets: Assets
}) {
  const [active, select] = useState(-1)
  const drag = useRef(-1)
  const items = entry.items
  const set = (items: Collection['items']) => change({ ...entry, items })
  const item = items[active]
  const patch = (fields: Partial<typeof item>) =>
    set(items.map((it, i) => (i === active ? { ...it, ...fields } : it)))
  const reorder = (i: number, to: number) => {
    set(move(items, i, to))
    select(to)
  }
  return (
    <>
      <Field
        label="Description"
        value={entry.description}
        onChange={(description) => change({ ...entry, description })}
      />
      <div className="tiles">
        {items.map((it, i) => (
          <button
            key={i}
            className={active === i ? 'current' : ''}
            onClick={() => select(i)}
            draggable
            onDragStart={() => (drag.current = i)}
            onDragEnd={() => (drag.current = -1)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (drag.current >= 0) reorder(drag.current, i)
            }}
          >
            {it.imageUrl ? (
              <img src={source(it.imageUrl)} alt="" loading="lazy" />
            ) : (
              <span>+ Image</span>
            )}
            {it.title || 'Untitled'}
          </button>
        ))}
      </div>
      <button
        className="add"
        onClick={() => {
          set([...items, { title: '', imageUrl: '', url: '', type: GalleryItemType.article }])
          select(items.length)
        }}
      >
        <Plus /> Add item
      </button>
      {item && (
        <div className="gallery-properties">
          <div className="row between">
            <strong>Item {active + 1}</strong>
            <Actions
              index={active}
              length={items.length}
              reorder={(to) => reorder(active, to)}
              remove={() => {
                set(items.filter((_, i) => active !== i))
                select(-1)
              }}
            />
          </div>
          <Field label="Title" value={item.title} onChange={(title) => patch({ title })} />
          <Field label="Link" value={item.url} onChange={(url) => patch({ url })} />
          <select
            aria-label="Category"
            value={item.type}
            onChange={(e) => patch({ type: e.target.value as GalleryItemType })}
          >
            {Object.values(GalleryItemType).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <Picture
            value={item.imageUrl}
            onChange={(imageUrl) => patch({ imageUrl })}
            assets={assets}
          />
          <button onClick={() => select(-1)}>Done</button>
        </div>
      )}
    </>
  )
}
