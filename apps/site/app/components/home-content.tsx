import { Component, lazy, Suspense, useLayoutEffect, useState, type ReactNode } from 'react'
import { ClientOnly, Link, useLocation } from '@tanstack/react-router'
import Markdown from 'react-markdown'
import type { Profile } from '@dylsteck/content/model'
import DSGrayIcon from './icons/ds-gray-icon'
import { PanelLayoutContext } from './panel-layout-context'
import { canCreateWebGL2 } from '../lib/webgl-context'

const DS3DIcon = lazy(() => import('./icons/ds-3d-icon'))

// One retry covers a GPU process that refuses the first context and then accepts one.
const maxLogoAttempts = 2

function StaticMonogram() {
  return (
    <div className="home-mark" data-logo-mode="fallback">
      <DSGrayIcon className="h-full w-full" />
    </div>
  )
}

class LogoErrorBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  private reported = false

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  componentDidCatch(): void {
    if (this.reported) return
    this.reported = true
    requestAnimationFrame(() => this.props.onFail())
  }

  render() {
    if (this.state.failed) return <StaticMonogram />
    return this.props.children
  }
}

function HomeLogo() {
  const [attempt, setAttempt] = useState(0)
  const [webgl, setWebgl] = useState<boolean | null>(null)

  useLayoutEffect(() => {
    if (
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (navigator as Navigator & { connection?: { saveData: boolean } }).connection?.saveData
    )
      return
    const timer = setTimeout(() => setWebgl(canCreateWebGL2()), 900)
    return () => clearTimeout(timer)
  }, [])

  if (webgl === false || attempt >= maxLogoAttempts) return <StaticMonogram />
  if (webgl === null) return <StaticMonogram />

  return (
    <LogoErrorBoundary key={attempt} onFail={() => setAttempt((current) => current + 1)}>
      <ClientOnly fallback={<StaticMonogram />}>
        <Suspense fallback={<StaticMonogram />}>
          <DS3DIcon size="large" />
        </Suspense>
      </ClientOnly>
    </LogoErrorBoundary>
  )
}

export default function HomeContent({
  children,
  profile,
}: {
  children: ReactNode
  profile: Profile | null
}) {
  const [isCollapsed, setIsCollapsed] = useState(true)
  const { pathname } = useLocation()
  const [expandedPath, setExpandedPath] = useState<string | null>(null)
  const expanded = expandedPath === pathname
  const isDetail = pathname !== '/'
  const toggleExpanded = () => {
    setExpandedPath((current) => (current === pathname ? null : pathname))
  }

  return (
    <PanelLayoutContext.Provider value={{ isExpanded: expanded, toggleExpanded }}>
      <div
        className={`home-layout${isCollapsed ? ' is-profile-collapsed' : ''}${expanded ? ' is-content-expanded' : ''}${isDetail ? ' is-detail-page' : ''}`}
      >
        <section
          className={`home-stage${isCollapsed ? ' is-collapsed' : ''}`}
          aria-label={profile?.title}
        >
          <Link
            to="/about"
            className="home-about-pill"
            aria-current={pathname === '/about' ? 'page' : undefined}
          >
            About
          </Link>
          <button
            type="button"
            className="home-panel-toggle"
            aria-label={isCollapsed ? 'Expand profile' : 'Collapse profile'}
            aria-expanded={!isCollapsed}
            aria-controls="home-profile-details"
            onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 19V5m-7 7 7-7 7 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <div className="home-logo" role="img" aria-label="Rotating DS monogram">
            <HomeLogo />
          </div>
          <div className="home-caption">
            <h1 className="mb-1 text-base font-medium text-neutral-700 dark:text-neutral-300">
              {profile?.title}
            </h1>
            <p className="home-compact-role text-xs text-neutral-500">{profile?.role}</p>
            <div id="home-profile-details" className="home-profile-details">
              <div className="max-w-sm text-sm text-neutral-500 [&_a]:underline">
                <Markdown skipHtml>{profile?.intro}</Markdown>
              </div>
            </div>
          </div>
        </section>
        <section
          className="home-feed"
          aria-label={
            pathname === '/'
              ? 'Feed'
              : pathname === '/about'
                ? 'About'
                : pathname.startsWith('/video/')
                  ? 'Video'
                  : 'Blog post'
          }
          data-scroll-restoration-id="home-content-panel"
        >
          {children}
        </section>
      </div>
    </PanelLayoutContext.Provider>
  )
}
