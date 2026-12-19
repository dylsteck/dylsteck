import Markdown from 'react-markdown'
import Viewport from './viewport'
import { EntryPreview, LibraryRail } from './library'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { diffLines } from 'diff'
import {
  PanelLeft,
  Ellipsis,
  Eye,
  Pencil,
  History,
  Undo2,
  Redo2,
  Settings2,
  Smartphone,
  Monitor,
  Download,
  X,
  ArrowLeft,
} from 'lucide-react'
import type { Library, Draft, Entry, Release } from '@dylsteck/content/model'
import { ContentBlock } from '@dylsteck/ui/content'
import Gallery from '@dylsteck/ui/gallery'
import { Body, type BodyHandle, Field, GalleryEditor, Picture, source, embed } from './editor'
import { slugifyTitle } from '@dylsteck/content/document'
import { formatDate } from '@dylsteck/ui/date'
import '@dylsteck/ui/global.css'
import 'react-farcaster-embed/dist/styles.css'
import './style.css'

async function request<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(
    '/api/' + path,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'X-Studio': '1' },
          body: body instanceof File ? body : JSON.stringify(body),
        },
  )
  if (!r.headers.get('Content-Type')?.includes('application/json'))
    throw Error('Sign in again, then retry.')
  const data = (await r.json()) as T & { error?: string }
  if (!r.ok) throw Error(data.error || 'Request failed')
  return data
}
type Kind = Exclude<Entry['kind'], 'pattern' | 'profile'>
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
function create(kind: Kind, title: string): Entry {
  const base = { title, key: crypto.randomUUID() }
  const date = new Date().toISOString().slice(0, 10)
  switch (kind) {
    case 'post':
      return {
        ...base,
        kind,
        slug: slugifyTitle(title),
        publishedAt: date,
        cover: '',
        summary: '',
        blocks: [{ type: 'markdown', source: '' }],
      }
    case 'app':
      return { ...base, kind, url: '', imageUrl: '', hidden: false }
    case 'gallery':
      return { ...base, kind, description: '', items: [] }
    case 'video':
      return { ...base, kind, id: '', date, banner: '', description: '' }
  }
}
function download(name: string, data: unknown) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  )
  a.download = name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
function describe(e?: Entry) {
  if (!e) return ''
  return (
    Object.entries(e)
      .filter(([k]) => !['key', 'kind'].includes(k))
      .map(([k, v]) =>
        Array.isArray(v)
          ? v.map((part) => part.source ?? Object.values(part).join(' · ')).join('\n')
          : k + ': ' + v,
      )
      .join('\n') + '\n'
  )
}
function Studio({ initial }: { initial: Library }) {
  const [lib, setLib] = useState(initial)
  // Legacy templates remain in the private export, never in the editor.
  const drafts = initial.drafts.filter((d) => d.entry.kind !== 'pattern')
  const first =
    drafts.find((d) => d.entry.key === location.hash.slice(1)) ??
    drafts.find((d) => d.entry.key === 'post-2025-recap') ??
    drafts.find((d) => d.entry.kind === 'post') ??
    drafts[0]
  const [entry, setEntry] = useState(first.entry)
  const [kind, setKind] = useState<Kind>(
    entry.kind === 'pattern' || entry.kind === 'profile' ? 'post' : entry.kind,
  )
  const [narrow, setNarrow] = useState(innerWidth <= 800)
  const [rail, setRail] = useState(!narrow)
  const workspace = useRef<HTMLElement>(null)
  const [compact, setCompact] = useState(innerWidth <= 640)
  useEffect(() => {
    const drawer = matchMedia('(max-width:800px)')
    const onDrawer = () => {
      setNarrow(drawer.matches)
      setRail(!drawer.matches)
    }
    const tools = new ResizeObserver(([entry]) => {
      const small = entry.contentRect.width < 640
      setCompact(small)
      if (small) setPhone(false)
    })
    tools.observe(workspace.current!)
    drawer.addEventListener('change', onDrawer)
    return () => {
      drawer.removeEventListener('change', onDrawer)
      tools.disconnect()
    }
  }, [])
  const [panel, setPanel] = useState<'settings' | 'history' | 'review' | 'preview' | null>(null)
  const [phone, setPhone] = useState(false)
  const [history, setHistory] = useState<Draft[]>([])
  const [saved, setSaved] = useState(first)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [generation, bump] = useState(0)
  const undo = useRef<Entry[]>([]),
    redo = useRef<Entry[]>([])
  const input = useRef<HTMLInputElement>(null)
  const body = useRef<BodyHandle>(null)
  const canvas = useRef<HTMLElement>(null)
  const previous = useRef<string>('')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    el.showModal()
    return () => el.close()
  }, [panel])
  const preview = panel === 'preview'
  const editorScroll = useRef(0)
  React.useLayoutEffect(() => {
    if (!preview && canvas.current) canvas.current.scrollTop = editorScroll.current
  }, [preview])
  const dirty = !equal(saved.entry, entry)
  const locked = busy || dirty || uploading
  const live = lib.live.entries.find((e) => e.key === entry.key)
  const entries = lib.drafts.map((d) => d.entry)
  const galleries = entries.filter((e) => e.kind === 'gallery')
  const affected = lib.live.entries.filter(
    (e) => e.kind === 'post' && e.blocks.some((b) => b.type === 'gallery' && b.id === entry.key),
  )
  const deps =
    entry.kind === 'post'
      ? galleries.filter(
          (g) =>
            entry.blocks.some((b) => b.type === 'gallery' && b.id === g.key) &&
            !equal(
              g,
              lib.live.entries.find((e) => e.key === g.key),
            ),
        )
      : []
  function edit(e: Entry) {
    undo.current = [...undo.current.slice(-79), entry]
    redo.current = []
    setEntry(e)
  }
  function revert(from: Entry[], to: Entry[]) {
    const last = from.pop()
    if (last) {
      to.push(entry)
      setEntry(last)
      bump((g) => g + 1)
    }
  }
  function record(d: Draft) {
    setLib((l) => ({ ...l, drafts: [d, ...l.drafts.filter((x) => x.entry.key !== d.entry.key)] }))
  }
  function open(d: Draft) {
    if (locked || d.entry.kind === 'pattern') return
    previous.current = entry.key
    location.replace('#' + d.entry.key)
    setEntry(d.entry)
    setSaved(d)
    if (d.entry.kind !== 'profile') setKind(d.entry.kind)
    setError('')
    setPanel(null)
    undo.current = []
    redo.current = []
    bump((g) => g + 1)
    if (innerWidth <= 800) setRail(false)
    editorScroll.current = 0
    canvas.current?.scrollTo(0, 0)
  }
  async function add(e: Entry) {
    if (locked) return
    setBusy(true)
    try {
      const { version } = await request<{ version: number }>('save', { entry: e, version: 0 })
      const d = { entry: e, version, updated: Date.now() }
      record(d)
      open(d)
    } catch (err) {
      setError(String(err))
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    if (!dirty || busy || error) return
    const timer = setTimeout(async () => {
      setBusy(true)
      try {
        const { version } = await request<{ version: number }>('save', {
          entry,
          version: saved.version,
        })
        const d = { entry, version, updated: Date.now() }
        record(d)
        setSaved(d)
      } catch (err) {
        setError(String(err))
      } finally {
        setBusy(false)
      }
    }, 650)
    return () => clearTimeout(timer)
  }, [entry, saved, busy, error])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (panel) setPanel(null)
        else if (innerWidth <= 800) setRail(false)
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        setPanel(null)
        setRail(true)
        requestAnimationFrame(() => input.current?.focus())
      }
    }
    function unload(e: BeforeUnloadEvent) {
      if (locked) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('keydown', key)
    window.addEventListener('beforeunload', unload)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('beforeunload', unload)
    }
  }, [locked, panel])
  async function publish(action: string, id?: string) {
    if (locked) return
    setBusy(true)
    try {
      const { live } = await request<{ live: Release }>(action, {
        base: lib.live.id,
        key: entry.key,
        version: saved.version,
        id,
      })
      setLib((l) => ({
        ...l,
        live,
        releases: [
          {
            id: live.id,
            created: Date.now(),
            label: action === 'restore' ? 'Restore ' + id?.slice(0, 8) : action + ' ' + entry.title,
          },
          ...l.releases,
        ],
      }))
      setPanel(null)
    } catch (err) {
      setError(String(err))
    } finally {
      setBusy(false)
    }
  }
  const assets = {
    media: lib.media,
    upload: async (file: File) => {
      setUploading(true)
      try {
        const { url } = await request<{ url: string }>('upload', file)
        setLib((l) => ({ ...l, media: [url, ...l.media] }))
        return url
      } catch (err) {
        setError(String(err))
        throw err
      } finally {
        setUploading(false)
      }
    },
  }
  const railVisible = rail && !preview
  const previewGalleries = lib.live.entries.filter((e) => e.kind === 'gallery')
  return (
    <div className={'studio' + (railVisible ? ' library-open' : '')}>
      {railVisible && (
        <button className="rail-mask" aria-label="Dismiss library" onClick={() => setRail(false)} />
      )}
      <LibraryRail
        visible={railVisible}
        library={lib}
        entry={entry}
        input={input}
        kind={kind}
        setKind={setKind}
        locked={locked}
        open={open}
        hide={() => setRail(false)}
        add={(name) => add(create(kind, name))}
        append={
          entry.kind === 'post'
            ? (block) => {
                if (narrow) setRail(false)
                body.current?.append(block)
              }
            : undefined
        }
        download={() => download('studio-export', lib)}
      />
      <main ref={workspace} inert={narrow && railVisible}>
        <header>
          {!preview && !rail && (
            <button
              className="detail-panel-toggle"
              title="Toggle library"
              onClick={() => setRail(!rail)}
            >
              <PanelLeft />
            </button>
          )}
          {previous.current && !preview && (
            <button
              className="previous"
              title="Previous entry"
              disabled={locked}
              onClick={() => open(lib.drafts.find((d) => d.entry.key === previous.current)!)}
            >
              <ArrowLeft />
            </button>
          )}
          <span role="status" className={'status' + (equal(entry, live) ? ' live' : '')}>
            {error
              ? 'Check draft'
              : uploading
                ? 'Uploading…'
                : busy
                  ? 'Saving…'
                  : dirty
                    ? 'Unsaved'
                    : equal(entry, live)
                      ? 'Published'
                      : 'Draft saved'}
          </span>
          <span className="space" />
          {preview ? (
            !compact && (
              <button onClick={() => setPhone(!phone)}>
                {phone ? <Monitor /> : <Smartphone />}
                {phone ? 'Desktop' : 'Phone'}
              </button>
            )
          ) : (
            <>
              {compact && (
                <button popoverTarget="editing-actions" title="More actions">
                  <Ellipsis />
                </button>
              )}
              <div
                id="editing-actions"
                className="editing-actions"
                popover={compact ? 'auto' : undefined}
                onClick={(e) => {
                  if (compact && (e.target as Element).closest('button'))
                    e.currentTarget.hidePopover()
                }}
              >
                {undo.current.length > 0 && (
                  <button
                    className="undo"
                    title="Undo"
                    onClick={() => revert(undo.current, redo.current)}
                  >
                    <Undo2 />
                    {compact && 'Undo'}
                  </button>
                )}
                {redo.current.length > 0 && (
                  <button
                    className="undo"
                    title="Redo"
                    onClick={() => revert(redo.current, undo.current)}
                  >
                    <Redo2 />
                    {compact && 'Redo'}
                  </button>
                )}
                <button
                  title="History"
                  disabled={locked}
                  onClick={async () => {
                    try {
                      setHistory(await request<Draft[]>('history?key=' + entry.key))
                      setPanel('history')
                    } catch (err) {
                      setError(String(err))
                    }
                  }}
                >
                  <History />
                  {compact && 'History'}
                </button>
                <button title="Details" onClick={() => setPanel('settings')}>
                  <Settings2 />
                  {compact && 'Details'}
                </button>
              </div>
            </>
          )}
          <button
            className="mode"
            onClick={() => {
              if (!preview) editorScroll.current = canvas.current?.scrollTop ?? 0
              setPanel(preview ? null : 'preview')
            }}
          >
            {preview ? <Pencil /> : <Eye />}
            {preview ? 'Edit' : 'Preview'}
          </button>
          {entry.kind !== 'pattern' && (
            <button
              className={equal(live, entry) ? 'manage' : 'primary'}
              disabled={locked}
              onClick={() => setPanel('review')}
            >
              {equal(live, entry) ? 'Manage' : compact ? 'Review' : 'Review changes'}
            </button>
          )}
        </header>
        {error && (
          <div className="warning" role="alert">
            {error} <button onClick={() => download('recovery', entry)}>Export draft</button>{' '}
            <button onClick={() => setError('')}>Retry</button>
          </div>
        )}
        <section className="scroll" ref={canvas} inert={uploading}>
          <div
            className={preview ? 'document-view preview' : 'document-view'}
            key={entry.key + String(preview)}
          >
            <Viewport phone={preview && phone}>
              <div
                className={'paper ' + (preview && phone ? 'phone' : '')}
                key={entry.key + '-' + generation}
              >
                {preview ? (
                  <h1>{entry.title}</h1>
                ) : (
                  <textarea
                    className="title"
                    rows={1}
                    aria-label="Title"
                    placeholder="Untitled"
                    value={entry.title}
                    onChange={(e) => edit({ ...entry, title: e.target.value })}
                  />
                )}
                {entry.kind === 'post' && (
                  <div className="date">
                    {entry.publishedAt ? formatDate(entry.publishedAt) : 'No date'}
                  </div>
                )}
                {'blocks' in entry && (
                  <article className="prose">
                    {preview ? (
                      entry.blocks.map((block, i) => (
                        <ContentBlock key={i} block={block} galleries={previewGalleries} />
                      ))
                    ) : (
                      <Body
                        ref={body}
                        blocks={entry.blocks}
                        change={(blocks) => edit({ ...entry, blocks })}
                        galleries={galleries}
                        assets={assets}
                        open={(key) => {
                          const d = lib.drafts.find((x) => x.entry.key === key)
                          if (d) open(d)
                        }}
                      />
                    )}
                  </article>
                )}
                {entry.kind === 'profile' && (
                  <div className="profile-fields">
                    {preview ? (
                      <>
                        <p>{entry.role}</p>
                        <Markdown skipHtml>{entry.intro}</Markdown>
                        {entry.portrait && (
                          <img width={200} src={source(entry.portrait)} alt={entry.title} />
                        )}
                        <Markdown skipHtml>{entry.about}</Markdown>
                        {entry.links.map((l, i) => (
                          <span key={i}>
                            {l.text} · {l.url}
                          </span>
                        ))}
                      </>
                    ) : (
                      <>
                        <Field
                          label="Role"
                          value={entry.role}
                          onChange={(role) => edit({ ...entry, role })}
                        />
                        <Field
                          label="Introduction · Markdown"
                          long
                          value={entry.intro}
                          onChange={(intro) => edit({ ...entry, intro })}
                        />
                        <Field
                          label="Search description"
                          long
                          value={entry.description}
                          onChange={(description) => edit({ ...entry, description })}
                        />
                        <Picture
                          value={entry.portrait}
                          onChange={(portrait) => edit({ ...entry, portrait })}
                          assets={assets}
                        />
                        <Field
                          label="About · Markdown"
                          long
                          value={entry.about}
                          onChange={(about) => edit({ ...entry, about })}
                        />
                        {entry.links.map((l, i) => (
                          <div className="row" key={i}>
                            <Field
                              label="Label"
                              value={l.text}
                              onChange={(text) =>
                                edit({
                                  ...entry,
                                  links: entry.links.map((v, j) => (i === j ? { ...v, text } : v)),
                                })
                              }
                            />
                            <Field
                              label="URL"
                              value={l.url}
                              onChange={(url) =>
                                edit({
                                  ...entry,
                                  links: entry.links.map((v, j) => (i === j ? { ...v, url } : v)),
                                })
                              }
                            />
                            <button
                              onClick={() =>
                                edit({ ...entry, links: entry.links.filter((_, j) => i !== j) })
                              }
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() =>
                            edit({ ...entry, links: [...entry.links, { text: '', url: '' }] })
                          }
                        >
                          Add link
                        </button>
                      </>
                    )}
                  </div>
                )}
                {entry.kind === 'gallery' &&
                  (preview ? (
                    <Gallery item={entry} />
                  ) : (
                    <GalleryEditor entry={entry} change={edit} assets={assets} />
                  ))}
                {entry.kind === 'app' && (
                  <>
                    <a
                      className="card"
                      href={/^https?:/.test(entry.url) ? entry.url : undefined}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {entry.imageUrl && <img src={source(entry.imageUrl)} alt="" />}
                      {entry.title} ↗
                    </a>
                    {!preview && (
                      <>
                        <Field
                          label="Destination"
                          value={entry.url}
                          onChange={(url) => edit({ ...entry, url })}
                        />
                        <Picture
                          value={entry.imageUrl}
                          onChange={(imageUrl) => edit({ ...entry, imageUrl })}
                          assets={assets}
                        />
                        <label>
                          <input
                            type="checkbox"
                            checked={entry.hidden}
                            onChange={(e) => edit({ ...entry, hidden: e.target.checked })}
                          />{' '}
                          Hide from feed
                        </label>
                      </>
                    )}
                  </>
                )}
                {entry.kind === 'video' && (
                  <>
                    <ContentBlock block={{ type: 'youtube', id: entry.id }} galleries={[]} />
                    {preview ? (
                      <p>{entry.description}</p>
                    ) : (
                      <>
                        <Field
                          label="YouTube URL or ID"
                          value={entry.id}
                          onChange={(v) => {
                            const p = embed(v)
                            edit({ ...entry, id: p?.type === 'youtube' ? p.id : v })
                          }}
                        />
                        <Field
                          label="Description"
                          long
                          value={entry.description}
                          onChange={(description) => edit({ ...entry, description })}
                        />
                        <Field
                          label="Date"
                          value={entry.date}
                          onChange={(date) => edit({ ...entry, date })}
                        />
                        <Picture
                          value={entry.banner}
                          label="Banner"
                          onChange={(banner) => edit({ ...entry, banner })}
                          assets={assets}
                        />
                      </>
                    )}
                  </>
                )}
              </div>
            </Viewport>
          </div>
        </section>
      </main>
      {panel && !preview && (
        <dialog
          ref={dialog}
          aria-labelledby="dialog-title"
          className={panel === 'review' ? 'dialog' : 'dialog drawer'}
          onCancel={() => setPanel(null)}
          onClick={(e) => {
            if (e.target === dialog.current) setPanel(null)
          }}
        >
          <section>
            <div className="row between dialog-heading">
              <h2 id="dialog-title">
                {
                  {
                    settings: 'Details',
                    history: 'History',
                    review: 'Review changes',
                    preview: '',
                  }[panel]
                }
              </h2>
              <button title="Close" onClick={() => setPanel(null)}>
                <X />
              </button>
            </div>
            {panel === 'settings' && (
              <>
                {entry.kind === 'post' && (
                  <>
                    <Field
                      label="Slug"
                      value={entry.slug}
                      onChange={(slug) => edit({ ...entry, slug })}
                    />
                    <Field
                      label="Publication date"
                      type="date"
                      value={entry.publishedAt}
                      onChange={(publishedAt) => edit({ ...entry, publishedAt })}
                    />
                    <Field
                      label="Summary"
                      long
                      value={entry.summary}
                      onChange={(summary) => edit({ ...entry, summary })}
                    />
                    <Picture
                      label="Cover"
                      value={entry.cover}
                      onChange={(cover) => edit({ ...entry, cover })}
                      assets={assets}
                    />
                    <div className="social-preview">
                      <span>Social preview</span>
                      <EntryPreview entry={entry} published={live} />
                    </div>
                  </>
                )}
                <button onClick={() => download(entry.key, entry)}>
                  <Download /> Export document
                </button>
              </>
            )}
            {panel === 'history' && (
              <>
                <h3>Draft checkpoints</h3>
                {!history.length && <p>No earlier saves yet.</p>}
                {history.map((d) => (
                  <button
                    key={d.version}
                    onClick={() => {
                      edit(d.entry)
                      bump((g) => g + 1)
                      setPanel(null)
                    }}
                  >
                    Restore draft ·{' '}
                    {d.updated ? new Date(d.updated).toLocaleString() : 'Original import'} · v
                    {d.version}
                  </button>
                ))}
                <h3>Site releases</h3>
                {lib.releases.map((r) => (
                  <button
                    key={r.id}
                    disabled={locked || lib.live.id === r.id}
                    onClick={() => {
                      if (
                        confirm(
                          'Restore the entire public site to this release? Your drafts will be preserved.',
                        )
                      )
                        publish('restore', r.id)
                    }}
                  >
                    {r.label} · {r.created ? new Date(r.created).toLocaleString() : 'Baseline'}
                  </button>
                ))}
              </>
            )}
            {panel === 'review' && (
              <>
                {affected.length > 0 && (
                  <p>Updates these posts · {affected.map((e) => e.title).join(', ')}</p>
                )}
                {deps.length > 0 && (
                  <p className="warning">
                    Publish gallery edits separately. Only live galleries appear in preview and on
                    the site. {deps.map((g) => g.title).join(', ')}
                  </p>
                )}
                {equal(entry, live) ? (
                  <p>This version is already published.</p>
                ) : (
                  <div className="changes">
                    {diffLines(describe(live), describe(entry))
                      .filter((p) => p.added || p.removed)
                      .map((p, i) => (
                        <div key={i} className={p.added ? 'added' : 'removed'}>
                          {p.added ? '+ ' : '− '}
                          {p.value}
                        </div>
                      ))}
                  </div>
                )}
                <div className="row between">
                  {live && entry.kind !== 'profile' && (
                    <button
                      disabled={locked}
                      onClick={() => {
                        if (
                          confirm('Remove this entry from the public site? Your draft stays here.')
                        )
                          publish('unpublish')
                      }}
                    >
                      Unpublish
                    </button>
                  )}
                  <button
                    className="primary"
                    disabled={locked || equal(live, entry)}
                    onClick={() => publish('publish')}
                  >
                    Publish now
                  </button>
                </div>
              </>
            )}
          </section>
        </dialog>
      )}
    </div>
  )
}
const root = createRoot(document.getElementById('root')!)
function loadLibrary() {
  root.render(
    <p className="boot" role="status">
      Opening Studio…
    </p>,
  )
  request<Library>('library')
    .then((data) => root.render(<Studio initial={data} />))
    .catch((e) =>
      root.render(
        <div className="boot" role="alert">
          <p>{String(e.message)}</p>
          <button onClick={loadLibrary}>Try again</button>
        </div>,
      ),
    )
}
loadLibrary()
