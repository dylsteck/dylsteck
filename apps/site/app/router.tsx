import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

// A static host has no server functions. Let the browser load the next HTML
// document, while the router still owns same-page filters and view switches.
if (import.meta.env.VITE_STATIC_EXPORT && typeof window !== 'undefined') {
  document.addEventListener(
    'click',
    (event) => {
      const link = event.target instanceof Element ? event.target.closest('a') : null
      if (link && link.origin === location.origin && link.pathname !== location.pathname)
        event.stopPropagation()
    },
    true,
  )
}

export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    scrollToTopSelectors: ['[data-scroll-restoration-id="home-content-panel"]'],
    defaultViewTransition: true,
    defaultPreload: import.meta.env.VITE_STATIC_EXPORT ? false : 'intent',
    defaultPreloadStaleTime: 30000,
    defaultStaleTime: import.meta.env.VITE_STATIC_EXPORT ? Infinity : 15000,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
