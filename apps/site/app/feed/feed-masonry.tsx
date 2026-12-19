import { useTransition, type CSSProperties, type ReactNode } from 'react'
import Image from '../components/image'
import { Link, useNavigate, useSearch, useLocation } from '@tanstack/react-router'
import type { FeedItem } from 'app/api/feed/types'
import FeedFilter, { FILTER_OPTIONS, FilterType, ViewMode } from '../components/feed-filter'

function parseFilterFromSearch(filter: string | undefined): FilterType {
  return FILTER_OPTIONS.includes(filter as FilterType) ? (filter as FilterType) : 'all'
}

export default function FeedMasonry({
  embedded = false,
  items: allItems,
}: {
  embedded?: boolean
  items: FeedItem[]
}) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const search = useSearch({ strict: false }) as {
    filter?: string
    view?: string
  }
  const [, startTransition] = useTransition()

  const activeFilter = parseFilterFromSearch(search.filter)
  const viewMode: ViewMode = search.view === 'list' ? 'list' : 'grid'

  const handleViewModeChange = (mode: ViewMode) => {
    startTransition(() => {
      navigate({
        to: pathname,
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          view: mode === 'grid' ? undefined : mode,
        }),
        replace: false,
      })
    })
  }

  const handleFilterChange = (filter: FilterType) => {
    startTransition(() => {
      const nextFilter = filter === 'all' ? undefined : filter
      navigate({
        to: pathname,
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          filter: nextFilter,
        }),
        replace: false,
      })
    })
  }

  const filteredItems =
    activeFilter === 'all'
      ? allItems
      : allItems.filter((item) => item.type === (activeFilter === 'apps' ? 'app' : activeFilter))

  return (
    <>
      <div className={embedded ? 'home-feed-toolbar' : 'pt-8 sm:pt-9'}>
        <FeedFilter
          embedded={embedded}
          activeFilter={activeFilter}
          onFilterChange={handleFilterChange}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
        />
      </div>
      <div
        className={
          embedded ? 'home-feed-items' : 'max-w-7xl mx-auto px-6 sm:px-8 pb-6 sm:pb-12 pt-2 sm:pt-4'
        }
      >
        {viewMode === 'grid' ? (
          <div className={`masonry-grid feed-grid ${embedded ? 'home-feed-grid' : ''}`}>
            {filteredItems.map((item, index) => (
              <FeedMasonryItem key={item.id} item={item} index={index} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredItems.map((item, index) => (
              <FeedListItem key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </>
  )
}

function FeedMasonryItem({ item, index }: { item: FeedItem; index: number }) {
  if (!item.imageUrl) {
    return <FeedListItem item={item} />
  }

  return (
    <FeedItemLink item={item} className={'group block'}>
      <div className="transition-opacity duration-200 hover:opacity-90">
        <div
          className={`relative w-full mb-2 aspect-[1200/630] overflow-hidden rounded-sm ${item.type === 'app' ? 'bg-neutral-50 dark:bg-neutral-900' : ''}`}
        >
          <Image
            src={item.imageUrl}
            srcSet={
              item.imageUrl.startsWith('/api/og/blog/')
                ? (import.meta.env.VITE_STATIC_EXPORT
                    ? item.imageUrl.replace(/\.png$/, '-600.webp')
                    : item.imageUrl + '?width=600') +
                  ' 600w, ' +
                  item.imageUrl +
                  ' 1200w'
                : undefined
            }
            alt={item.title}
            priority={index < 2}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            fill
            className={item.type === 'app' ? 'object-contain p-8 sm:p-10' : 'object-cover'}
            sizes="(max-width: 639px) 100vw, (max-width: 767px) 50vw, 25vw"
          />
        </div>
        <p className="text-[13px] leading-snug text-neutral-700 dark:text-neutral-300 group-hover:text-black dark:group-hover:text-white transition-colors">
          {item.title}
        </p>
      </div>
    </FeedItemLink>
  )
}

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'yesterday'
  if (diffDays < 7) return `${diffDays}d ago`

  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  const sameYear = date.getFullYear() === now.getFullYear()
  return sameYear
    ? `${months[date.getMonth()]} ${date.getDate()}`
    : `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
}

function FeedListItem({ item }: { item: FeedItem }) {
  const className = 'group block'

  return (
    <FeedItemLink item={item} className={className}>
      <div className="flex items-baseline justify-between gap-4 py-1 transition-all duration-200 hover:opacity-70">
        <div className="min-w-0">
          <p className="text-sm text-neutral-900 dark:text-neutral-100 truncate">{item.title}</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-500 mt-0.5">
            {item.type === 'app' ? 'App' : item.type}
          </p>
        </div>
        {item.date && (
          <span className="text-xs text-neutral-500 dark:text-neutral-500 shrink-0 tabular-nums">
            {formatRelativeDate(item.date)}
          </span>
        )}
      </div>
    </FeedItemLink>
  )
}

function FeedItemLink({
  item,
  children,
  ...props
}: {
  item: FeedItem
  children: ReactNode
  className?: string
  style?: CSSProperties
}) {
  function warmImage() {
    if (
      !item.leadImage ||
      (navigator as Navigator & { connection?: { saveData: boolean } }).connection?.saveData
    )
      return
    const image = new window.Image()
    image.fetchPriority = 'low'
    image.src = item.leadImage
  }
  return item.type === 'app' ? (
    <a href={item.url} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  ) : (
    <Link onPointerEnter={warmImage} onFocus={warmImage} to={item.url} {...props}>
      {children}
    </Link>
  )
}
