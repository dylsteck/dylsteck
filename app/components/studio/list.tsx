import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { listEntries, type LibraryEntry } from '../../content/catalog'
import type { EntryKind } from '../../content/types'

const filters: Array<EntryKind | 'all' | 'drafts'> = ['all', 'drafts', 'post', 'video', 'app']

function matches(entry: LibraryEntry, filter: (typeof filters)[number]) {
  if (filter === 'all') return true
  if (filter === 'drafts') return entry.status === 'draft'
  return entry.kind === filter
}

export default function StudioList({
  active,
}: {
  active?: { kind: EntryKind; id: string }
}) {
  const [filter, setFilter] = useState<(typeof filters)[number]>('all')
  const entries = listEntries().filter((entry) => matches(entry, filter))

  return (
    <div className="px-4 py-4">
      <div className="mb-4 flex flex-wrap gap-x-2 gap-y-1 text-xs text-neutral-500">
        {filters.map((item, index) => (
          <span key={item} className="flex items-center gap-2">
            {index > 0 && <span>/</span>}
            <button
              type="button"
              className={`cursor-pointer hover:text-neutral-900 dark:hover:text-neutral-100 ${
                filter === item ? 'font-medium text-neutral-900 dark:text-neutral-100' : ''
              }`}
              onClick={() => setFilter(item)}
            >
              {item === 'drafts' ? 'drafts' : item === 'all' ? 'all' : `${item}s`}
            </button>
          </span>
        ))}
      </div>
      <div className="flex flex-col">
        {entries.map((entry) => {
          const selected = active?.kind === entry.kind && active.id === entry.id
          return (
            <Link
              key={`${entry.kind}-${entry.id}`}
              to="/studio/$kind/$id"
              params={{ kind: entry.kind, id: entry.id }}
              className={`border-b border-neutral-100 py-2 dark:border-neutral-900 ${
                selected ? 'text-neutral-900 dark:text-neutral-100' : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <p className="truncate text-sm">{entry.title}</p>
              <p className="text-[11px] text-neutral-500">
                {entry.kind}
                {entry.status === 'draft' ? ' · draft' : ''}
                {entry.date ? ` · ${entry.date}` : ''}
              </p>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
