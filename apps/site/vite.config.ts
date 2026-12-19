import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { resolve } from 'node:path'

const isNodeTarget = process.env.DEPLOY_TARGET === 'node'

export default defineConfig({
  define: { 'import.meta.env.VITE_RELEASE_BUILD': JSON.stringify(crypto.randomUUID()) },
  resolve: {
    dedupe: ['react', 'react-dom'],
    tsconfigPaths: true,
    noExternal: ['react-tweet', 'react-farcaster-embed', '@farcaster/miniapp-sdk', 'cf-workers-og'],
  },
  ssr: {
    noExternal: ['react-tweet', 'react-farcaster-embed', '@farcaster/miniapp-sdk', 'cf-workers-og'],
  },
  plugins: [
    isNodeTarget && {
      name: 'public-snapshot',
      enforce: 'pre',
      resolveId(id, importer) {
        if (id === 'virtual:studio-baseline') return '\0' + id
        if (id.endsWith('/storage') && importer?.includes('/app/'))
          return resolve('app/content/node-storage.ts')
      },
      async load(id) {
        if (id === '\0virtual:studio-baseline')
          return (
            'export default ' +
            JSON.stringify((await import('@dylsteck/content/baseline')).baseline())
          )
      },
    },
    isNodeTarget
      ? nitro()
      : cloudflare({
          viteEnvironment: { name: 'ssr' },
          persistState: { path: resolve('../../.wrangler/state') },
        }),
    tailwindcss(),
    tanstackStart({
      srcDirectory: 'app',
      router: {
        routesDirectory: 'routes',
        generatedRouteTree: 'routeTree.gen.ts',
      },
    }),
    viteReact(),
  ],
})
