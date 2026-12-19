import { useEffect, useRef, useState } from 'react'
import { UserRound, Download, List, LayoutGrid, PanelLeft, Plus, Search, X } from 'lucide-react'
import { DS_ICON_GREY_SVG } from '@dylsteck/ui/ds-icon-grey'
import type { Draft, Entry, Library, Part } from '@dylsteck/content/model'
import { ComponentGrid } from './component-preview'
import { findComponents } from './components'
import { studioPostImage } from './post-image'
import { source } from './editor'

const kinds = {
  post: 'Posts',
  app: 'Apps',
  gallery: 'Galleries',
  video: 'Videos',
}
type Kind = keyof typeof kinds
const views = { list: List, grid: LayoutGrid }
type View = keyof typeof views

const site = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'http://localhost:3000'
  : 'https://dylansteck.com'

export function EntryPreview({
  entry,
  published,
}: {
  entry: Exclude<Entry, { kind: 'pattern' }>
  published?: Entry
}) {
  const urls =
    entry.kind === 'gallery'
      ? entry.items.slice(0, 4).map((item) => item.imageUrl)
      : [
          entry.kind === 'post'
            ? studioPostImage(entry, published, site)
            : entry.kind === 'video'
              ? entry.banner
              : entry.kind === 'profile'
                ? entry.portrait
                : entry.imageUrl,
        ]
  return (
    <span aria-hidden="true" className={'entry-preview ' + entry.kind}>
      {(urls.length ? urls : ['']).map((url, index) => (
        <span key={index}>
          {entry.kind === 'post' ? (
            <span className="post-fallback">
              <img src={logo} alt="" />
              <span>{entry.title || 'Untitled'}</span>
              <small>
                Dylan Steck
                <br />
                {entry.publishedAt && Number.isFinite(Date.parse(entry.publishedAt))
                  ? fullDate.format(new Date(entry.publishedAt))
                  : ''}
              </small>
            </span>
          ) : entry.kind === 'app' ? (
            entry.title.slice(0, 1).toUpperCase()
          ) : (
            <img src={logo} alt="" />
          )}
          {url && (
            <img
              key={url}
              className="cover-image"
              src={source(url)}
              loading="lazy"
              alt=""
              onError={(e) => (e.currentTarget.hidden = true)}
            />
          )}
        </span>
      ))}
    </span>
  )
}

const fullDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' })
const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: '2-digit',
  timeZone: 'UTC',
})
function detail(e: Entry) {
  switch (e.kind) {
    case 'post':
      return Number.isFinite(Date.parse(e.publishedAt))
        ? shortDate.format(new Date(e.publishedAt))
        : ''
    case 'gallery':
      return e.items.length + ' items'
    case 'video':
      return e.date.match(/\d{4}/)?.[0]
    case 'app':
      return e.hidden ? 'Hidden' : ''
  }
}
const logo = 'data:image/svg+xml,' + encodeURIComponent(DS_ICON_GREY_SVG)

export function LibraryRail({
  library,
  entry,
  locked,
  visible,
  hide,
  open,
  add,
  append,
  download,
  input,
  kind,
  setKind,
}: {
  library: Library
  entry: Entry
  locked: boolean
  visible: boolean
  hide: () => void
  open: (d: Draft) => void
  add: (name: string) => void
  append?: (block: Part) => void
  download: () => void
  input: React.RefObject<HTMLInputElement | null>
  kind: Kind
  setKind: (k: Kind) => void
}) {
  const [query, search] = useState('')
  const [creating, setCreating] = useState(false)
  const [name, rename] = useState('')
  const title = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [catalog, showCatalog] = useState(false)
  const [layouts, setLayouts] = useState(() => {
    const saved: Partial<Record<Kind, View>> = {}
    try {
      for (const key of Object.keys(kinds) as Kind[]) {
        if (localStorage.getItem('studio.layout.' + key) === 'grid') saved[key] = 'grid'
      }
    } catch {
      /* Storage may be disabled. */
    }
    return saved
  })
  const view = layouts[kind] ?? 'list'
  const grid = !catalog && view === 'grid'
  function changeView(next: View) {
    setLayouts((prev) => ({ ...prev, [kind]: next }))
    try {
      localStorage.setItem('studio.layout.' + kind, next)
    } catch {
      /* Keep the session preference. */
    }
    listRef.current?.scrollTo(0, 0)
  }
  const profile = library.drafts.find((d) => d.entry.kind === 'profile')
  const matches = findComponents(query)
  const filter = query.trim().toLowerCase()
  const list = library.drafts
    .filter((d) => !catalog && d.entry.kind !== 'pattern')
    .filter((d) => (filter ? d.entry.title.toLowerCase().includes(filter) : d.entry.kind === kind))
    .sort(
      (a, b) =>
        b.updated - a.updated ||
        (!filter && a.entry.kind === 'post' && b.entry.kind === 'post'
          ? b.entry.publishedAt.localeCompare(a.entry.publishedAt)
          : a.entry.title.localeCompare(b.entry.title)),
    )
  useEffect(() => {
    if (creating) title.current?.focus()
  }, [creating])
  useEffect(() => {
    showCatalog(false)
    setCreating(false)
    search('')
    rename('')
  }, [entry.key, kind])
  useEffect(() => {
    if (!visible) setCreating(false)
  }, [visible])
  useEffect(() => {
    listRef.current?.scrollTo(0, 0)
  }, [kind, filter, catalog])
  return (
    <div className="rail" inert={!visible}>
      <aside aria-label="Library">
        <div className="brand">
          <img alt="" src={logo} /> Studio
          {profile && (
            <button
              className="profile-link"
              title="Site profile"
              aria-label="Site profile"
              disabled={locked}
              onClick={() => open(profile)}
            >
              <UserRound />
            </button>
          )}
          <button className="close" title="Hide library" onClick={hide}>
            <PanelLeft />
          </button>
        </div>
        <nav aria-label="Content type">
          {(Object.keys(kinds) as Kind[]).map((k) => (
            <button
              key={k}
              aria-pressed={!catalog && kind === k && !filter}
              onClick={() => {
                showCatalog(false)
                setKind(k)
                search('')
                setCreating(false)
              }}
            >
              {kinds[k]}
            </button>
          ))}
          <button
            aria-pressed={catalog}
            onClick={() => {
              showCatalog(true)
              search('')
              setCreating(false)
            }}
          >
            Components
          </button>
        </nav>
        <div className="rail-actions">
          <div className="search">
            <Search />
            <input
              aria-label={catalog ? 'Search components' : 'Search everything'}
              ref={input}
              placeholder={catalog ? 'Search components' : 'Search'}
              value={query}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') search('')
              }}
            />
            {query ? (
              <button onClick={() => search('')} title="Clear search">
                <X />
              </button>
            ) : (
              <kbd>⌘K</kbd>
            )}
          </div>
          {!catalog && (
            <button
              className="new-entry"
              aria-expanded={creating}
              disabled={locked}
              title={'New ' + kind}
              onClick={() => {
                setCreating(!creating)
                search('')
              }}
            >
              {creating ? <X /> : <Plus />}
            </button>
          )}
        </div>
        {creating && (
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim() && !locked) add(name.trim())
            }}
          >
            <input
              ref={title}
              value={name}
              placeholder={'New ' + kind + ' name'}
              aria-label={'New ' + kind + ' name'}
              onChange={(e) => rename(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setCreating(false)
              }}
            />
            <button className="primary" disabled={!name.trim() || locked}>
              Create
            </button>
          </form>
        )}
        <div
          className={grid && list.length ? 'library entry-grid' : 'library'}
          key={catalog ? 'components' : kind}
          ref={listRef}
        >
          {catalog && <ComponentGrid items={matches} select={append} />}
          {!(catalog ? matches : list).length && (
            <div className="empty">
              {filter ? 'No matches' : 'No ' + kinds[kind].toLowerCase() + ' yet.'}
            </div>
          )}
          {list.map((d) => {
            const e = d.entry
            if (e.kind === 'pattern') return null
            const current = e.key === entry.key
            const published = library.live.entries.find((x) => x.key === e.key)
            const draft = JSON.stringify(e) !== JSON.stringify(published)
            const image =
              e.kind === 'app'
                ? e.imageUrl
                : e.kind === 'video'
                  ? e.banner
                  : e.kind === 'gallery'
                    ? e.items[0]?.imageUrl
                    : null
            return (
              <button
                key={e.key}
                title={e.title}
                disabled={locked}
                aria-current={current ? 'page' : undefined}
                className={current ? 'current' : ''}
                onClick={() => {
                  open(d)
                  search('')
                }}
              >
                {grid ? (
                  <EntryPreview entry={e} published={published} />
                ) : (
                  image && (
                    <img
                      alt=""
                      src={source(image)}
                      loading="lazy"
                      onError={(e) => (e.currentTarget.hidden = true)}
                    />
                  )
                )}
                <span className="entry-title">{e.title || 'Untitled'}</span>
                {draft && <i title="Unpublished changes" />}
                <small>{filter ? kinds[e.kind] : detail(e)}</small>
              </button>
            )
          })}
        </div>
        <footer>
          {!catalog && (
            <div className="layout-toggle" role="group" aria-label="Library layout">
              {(Object.keys(views) as View[]).map((mode) => {
                const Icon = views[mode]
                const label = mode === 'grid' ? 'Grid view' : 'List view'
                return (
                  <button
                    key={mode}
                    aria-label={label}
                    title={label}
                    aria-pressed={view === mode}
                    onClick={() => changeView(mode)}
                  >
                    <Icon />
                  </button>
                )
              })}
            </div>
          )}
          <span>
            {catalog ? matches.length : list.length}{' '}
            {filter ? 'results' : catalog ? 'components' : kinds[kind].toLowerCase()}
          </span>
          <button title="Export library" onClick={download}>
            <Download />
          </button>
        </footer>
      </aside>
    </div>
  )
}
