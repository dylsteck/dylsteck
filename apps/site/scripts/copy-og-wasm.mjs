import { cpSync } from 'node:fs'

// Nitro bundles cf-workers-og into _ssr, where it resolves its WASM relative to import.meta.url.
cpSync('node_modules/cf-workers-og/dist/wasm', '.output/server/_ssr/wasm', { recursive: true })
import { existsSync } from 'node:fs'
if (existsSync('../../.content/media'))
  cpSync('../../.content/media', '.output/public/media', { recursive: true })
