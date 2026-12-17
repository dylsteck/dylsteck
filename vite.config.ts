import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { studioDevPlugin } from './app/studio/dev-plugin.ts'

const isNodeTarget = process.env.DEPLOY_TARGET === 'node'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    noExternal: [
      'react-tweet',
      'react-farcaster-embed',
      '@farcaster/miniapp-sdk',
      'cf-workers-og',
      'next-mdx-remote',
    ],
  },
  ssr: {
    noExternal: [
      'react-tweet',
      'react-farcaster-embed',
      '@farcaster/miniapp-sdk',
      'cf-workers-og',
      'next-mdx-remote',
    ],
  },
  plugins: [
    studioDevPlugin(),
    isNodeTarget
      ? nitro()
      : cloudflare({ viteEnvironment: { name: 'ssr' } }),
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
