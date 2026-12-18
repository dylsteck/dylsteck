# AGENTS.md

This is the repo for [dylansteck.com](https://dylansteck.com) — Dylan Steck's personal site. Read this file before making changes.

## Stack

- [Vite 8](https://vite.dev/) + [TanStack Start](https://tanstack.com/start) + [TanStack Router](https://tanstack.com/router) for routing, SSR, and server routes.
- [Cloudflare Workers](https://developers.cloudflare.com/workers/) as the primary runtime via [`@cloudflare/vite-plugin`](https://developers.cloudflare.com/workers/vite-plugin/) + [Wrangler](https://developers.cloudflare.com/workers/wrangler/).
- [Nitro](https://nitro.build/) is still used for the optional Docker/Node image (`DEPLOY_TARGET=node`, produced as `.output/server/`).
- [React 19](https://react.dev/) + [Tailwind CSS 4](https://tailwindcss.com/) for the UI (via `@tailwindcss/vite`).
- Structured content in D1 and published R2 snapshots. React Markdown and explicit React components render articles.
- [cf-workers-og](https://github.com/kvnang/cf-workers-og) for dynamic OG images (Workers-compatible `ImageResponse`).
- [@farcaster/miniapp-sdk](https://miniapps.farcaster.xyz) — the site is a Farcaster Mini App.
- [react-three/fiber](https://r3f.docs.pmnd.rs/) + [drei](https://drei.docs.pmnd.rs/) for the homepage's 3D "DS" logo.
- Use pnpm with Node 22.13+ and the pinned package manager version. Run scripts from the workspace root.

## Architecture

- `apps/site` contains the public Worker, Vite config, public assets and optional Nitro build. Site paths below are relative to this folder.
- `apps/studio` contains the private Worker, editor, D1 schema and local seed command.
- `packages/content` owns validation, parsing, Markdown serialization, release logic and original import fixtures.
- `packages/ui` owns the shared React renderer, gallery, embeds and global CSS.
- Use workspace package exports for shared code. Keep the site and Studio independent of each other's source trees.

### Key conventions

- **File-based routes**: dots in filenames denote URL segments; literal dots/brackets in URLs are escaped with `[.]`. Dynamic params use `$id`. Server-only routes have a `server: { handlers: { GET, POST, ... } }` property and no `component`.
- **Metadata / SEO**: Every page route sets `head: () => ({ meta, links, scripts })` — duplicate static metadata lives in `__root.tsx`, page-specific metadata lives on each route. Both `fc:frame` and `fc:miniapp` Farcaster embeds are emitted via `createMiniAppEmbed()` in `app/lib/site.ts`.
- **Navigation**: Use `<Link to="/path" params={{ id }} />` from `@tanstack/react-router`, not `<a>`, for internal links. Use `useNavigate`, `useLocation`, `useSearch` — not window.history or URL parsing.
- **Search params**: Typed `validateSearch` on the route defines the shape; `useSearch({ strict: false })` on consumers.
- **Server functions**: Use `createServerFn({ method: 'GET' }).inputValidator(v).handler(fn)` for server-only logic that a loader / client needs. Do not use `fs` / `path` / `process.cwd()` — Workers have no disk. Bundle static content with `import.meta.glob` (see `app/blog/utils.ts`).
- **Images**: Use `app/components/image.tsx` (plain `<img>` with the same `fill` / `sizes` / `priority` / `width` / `height` prop shape that Next's `next/image` had).
- **Article components**: Render typed data in `packages/ui/content.tsx`. Never evaluate CMS content as JSX. Legacy tags are parsed only during import.
- **CSS**: Tailwind 4 via `@tailwindcss/vite`. No `postcss.config.js`. Shared CSS lives in `packages/ui/global.css`, imported from `__root.tsx` via `?url`.
- **Fonts**: Geist loaded from Google Fonts (Geist + Geist Mono); do not use the `geist` npm package (Next-only).
- **Blog markdown content-negotiation**: Middleware in `app/start.ts` intercepts `GET /blog/:id` with `Accept: text/markdown` (or `text/x-markdown`, `application/markdown`) and returns processed markdown directly without going through the HTML page.
- **Content studio**: `pnpm run studio` runs the isolated local editor on port 8787. Read `apps/studio/README.md` for storage, publication and Access setup. The public Worker only binds the published bucket. Keep local auth separate from production.

### Things to avoid

- Do not re-introduce `next`, `next/*` imports, or `'use client'` directives.
- Do not commit `app/routeTree.gen.ts` (auto-generated, gitignored).
- Do not add `postcss.config.js` — Tailwind 4 is wired through its Vite plugin.
- Do not read the filesystem at runtime (`fs`, `process.cwd()`). Workers have no disk; Docker should not depend on copying source markdown either. Use `import.meta.glob`.
- If adding packages that bundle their own Buffer / Node polyfills (like `@farcaster/miniapp-sdk`), add them to `noExternal` in `vite.config.ts` so SSR doesn't try to use Node's builtin `buffer` module.
- Use `pnpm --filter @dylsteck/site add` or the corresponding workspace name. Run Wrangler from the relevant app with `pnpm --filter @dylsteck/site exec wrangler`.

## Development

```sh
pnpm install --frozen-lockfile
pnpm run dev                      # vite + workerd on :3000 (Cloudflare local runtime)
pnpm run build                    # Cloudflare Workers build (default)
pnpm run preview                  # vite preview in workerd
pnpm run deploy                   # build + wrangler deploy
pnpm run build:node               # Nitro Node build for the Docker image
pnpm run start                    # node .output/server/index.mjs (after build:node)
```

## Testing requirements

Before considering work complete:

1. **Vite build must pass**: `pnpm run build` (Cloudflare target) finishes successfully. For Docker/Nitro changes, also run `pnpm run build:node` and confirm `apps/site/.output/` is produced.
2. **For any non-trivial change**: Run `pnpm run dev` and verify the affected routes in Chrome. Manually click through the CUJs that touch your change (topbar nav, feed filters, blog post render, etc.).
3. **For anything that changes the Cloudflare runtime, wrangler config, or Worker-sensitive deps:** `pnpm run build` plus a local `vite preview` / `wrangler dev` smoke test of page routes, JSON APIs, OG images, and markdown content-negotiation.
4. **For anything that changes the Docker/Nitro path:** validate the Docker image. See the next section.

### Validating the Docker image

The `Dockerfile` is the optional self-host path.

You can build & run it from the repo root. If the sandbox doesn't have Docker pre-installed:

```sh
sudo apt-get update && sudo apt-get install -y docker.io
sudo dockerd --iptables=false --bridge=none > /tmp/dockerd.log 2>&1 &
sleep 6
sudo docker info | grep "Server Version"         # confirm the daemon is up
```

Then build and run:

```sh
cd /workspace
sudo docker build --network host -t dylsteck-test .
sudo docker run -d --network host --name dylsteck-run -e PORT=3100 dylsteck-test
sleep 5
```

Smoke-test every category of route (page route, static server route, JSON API, dynamic OG, markdown content-negotiation):

```sh
for p in / /feed /rss /robots.txt /sitemap.xml /llms.txt /.well-known/farcaster.json \
         '/feed?filter=apps' /about /blog/2025-recap /blog/agentic-workspaces /api/feed; do
  printf "%-40s " "$p"
  curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3100$p"
done
curl -s -H "Accept: text/markdown" -o /dev/null \
  -w "/blog/2025-recap (md): %{content_type} %{http_code}\n" \
  "http://localhost:3100/blog/2025-recap"
curl -s -H "Accept: application/json" -o /dev/null \
  -w "/api/feed (json): %{content_type} %{http_code}\n" \
  "http://localhost:3100/api/feed"
```

All routes should return `200`. `/blog/2025-recap (md)` must return `text/markdown; charset=utf-8`. `/api/feed (json)` must return `application/json`.

If anything is `500`, inspect the container logs:

```sh
sudo docker logs dylsteck-run | tail -50
```

Typical real issues surfaced via this test:

- Missing Node polyfills for packages that ship Buffer / process inline — add the package to `resolve.noExternal` + `ssr.noExternal` in `vite.config.ts`.

Cleanup when done:

```sh
sudo docker stop dylsteck-run && sudo docker rm dylsteck-run
```

## Code style

- TypeScript, but `strict: false` / `strictNullChecks: true`. Prefer explicit types on public APIs; infer inside functions.
- Tailwind utility classes over CSS modules. Keep custom CSS in `packages/ui/global.css`.
- Route handlers return native `Response` objects.
- Don't narrate with obvious comments. Explain non-obvious intent only.

## Git

- Work on a `cursor/<descriptive-name>-0175` branch off `main`. Don't commit to `main` directly.
- One commit per logical change. Descriptive messages.
- Don't commit `node_modules/`, `.output/`, `app/routeTree.gen.ts`, or any other generated / installed artifacts (`.gitignore` already handles these).

## Studio components

For new article components or presentation variants, use [.agents/skills/dylsteck-component/SKILL.md](.agents/skills/dylsteck-component/SKILL.md).
