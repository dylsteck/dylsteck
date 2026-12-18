import { useEffect, useRef, useState } from 'react'
import { Download, PanelLeft, Plus, Search, X } from 'lucide-react'
import { DS_ICON_GREY_SVG } from '@dylsteck/ui/ds-icon-grey'
import type { Draft, Entry, Library, Part } from '@dylsteck/content/model'
import { findComponents } from './components'
import { source } from './editor'

const kinds = {
  post: 'Posts',
  app: 'Apps',
  gallery: 'Galleries',
  video: 'Videos',
}
type Kind = keyof typeof kinds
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
        <div className="library" key={catalog ? 'components' : kind} ref={listRef}>
          {catalog && (
            <>
              <div className="component-hint">
                {append
                  ? 'Select to add to the end of this post.'
                  : 'Open a post to insert components.'}
              </div>
              {matches.map(({ name, description, icon: Icon, block }) => (
                <button
                  className="component-row"
                  key={name}
                  disabled={!append}
                  onClick={() => append?.(block)}
                >
                  <Icon />
                  <span>
                    {name}
                    <small>{description}</small>
                  </span>
                </button>
              ))}
            </>
          )}
          {!(catalog ? matches : list).length && (
            <div className="empty">
              {filter ? 'No matches' : 'No ' + kinds[kind].toLowerCase() + ' yet.'}
            </div>
          )}
          {list.map((d) => {
            const e = d.entry
            if (e.kind === 'pattern') return null
            const current = e.key === entry.key
            const draft =
              JSON.stringify(e) !==
              JSON.stringify(library.live.entries.find((x) => x.key === e.key))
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
                {image && (
                  <img
                    alt=""
                    src={source(image)}
                    loading="lazy"
                    onError={(e) => (e.currentTarget.hidden = true)}
                  />
                )}
                <span>{e.title || 'Untitled'}</span>
                {draft && <i title="Unpublished changes" />}
                <small>{filter ? kinds[e.kind] : detail(e)}</small>
              </button>
            )
          })}
        </div>
        <footer>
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
