import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import StudioList from './list'
import type { EntryKind } from '../../content/types'

export default function StudioShell({
  children,
  active,
}: {
  children: ReactNode
  active?: { kind: EntryKind; id: string }
}) {
  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
      <header className="flex items-center justify-between border-b border-neutral-200 px-5 py-3 dark:border-neutral-800">
        <Link to="/studio" className="text-sm font-medium">
          Studio
        </Link>
        <Link to="/" className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100">
          View site
        </Link>
      </header>
      {!import.meta.env.DEV && (
        <p className="border-b border-neutral-200 px-5 py-2 text-xs text-neutral-500 dark:border-neutral-800">
          This build can read content. Saving writes files when you run bun run dev.
        </p>
      )}
      <div className="mx-auto flex max-w-6xl">
        <aside className="sticky top-0 hidden h-[calc(100vh-41px)] w-64 shrink-0 overflow-y-auto border-r border-neutral-200 dark:border-neutral-800 md:block">
          <StudioList active={active} />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}
