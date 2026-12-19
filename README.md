# dylsteck

![Homepage and chronological feed](docs/screenshots/home.png)

The homepage of Dylan Steck, live at [dylansteck.com](https://dylansteck.com)

## Features

The site is optimized for performance and SEO, requires minimal outside dependencies, and works as a [Farcaster mini app](https://miniapps.farcaster.xyz)

Features/packages used include:

- [Farcaster mini app SDK](https://miniapps.farcaster.xyz)
- [Geist](https://vercel.com/font)
- [TailwindCSS](https://tailwindcss.com/)
- [TanStack Start](https://tanstack.com/start) on [Vite](https://vite.dev/) + [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- Structured articles with Markdown, galleries and interactive React blocks
- Optimized for SEO (sitemap, robots, JSON-LD schema)
- RSS feed

Originally built on top of this [Next.js MDX boilerplate repo](https://github.com/vercel/examples/tree/main/solutions/blog)

## Workspace

Use Node 22.13+ and the Bun version pinned in the root package manifest. Run commands from the repository root.

- `apps/site` serves the public site from published R2 releases.
- `apps/studio` runs the private editor and handles D1 drafts and media.
- `packages/content` contains the schema, Markdown tools and a small synthetic example.
- `packages/ui` contains the article renderer, embeds, galleries and shared styles.

## Development

```sh
corepack enable
bun install --frozen-lockfile
# Optional before the first start, with authenticated Wrangler
bun run content:pull
bun run dev
```

## Studio

A fresh checkout starts with synthetic examples if you skip the pull. Public records live in Cloudflare. A pull refreshes the ignored build snapshot in `.content`. It leaves existing local Studio data intact.

Run `bun run studio` in another terminal. Open [Studio](http://127.0.0.1:8787) to edit and [the site](http://localhost:3000) to see locally published changes. Both share local Wrangler state. [Studio setup and publishing](apps/studio/README.md) covers Access, data import, media and rollback.

## Verification

Run `bun run test`, `bun run check:content`, `bun run studio:build`, `bun run build` and `bun run typecheck`. Build the site before typechecking on a fresh checkout to generate the route tree. With the same snapshot as the running server, use `bun run check:site http://localhost:4173` to test every post, video, content endpoint and social image size.

## Deployment

Primary host is [Cloudflare Workers](https://developers.cloudflare.com/workers/):

```sh
bun run deploy
```

Pushes to `main` also deploy via `.github/workflows/deploy.yml` (needs a `CLOUDFLARE_API_TOKEN` repo secret with Workers edit permission). Custom domains `dylansteck.com` and `www.dylansteck.com` are declared in `apps/site/wrangler.jsonc`. Deploy Studio independently with `bun run studio:deploy` after configuring Access.

## Snapshots and self-hosting

Use `bun run content:pull` for the hosted release or `bun run content:pull --local` for the local public release. Both update the build input. Drafts stay private. Run these commands after the pull.

- `bun run export:static` renders a root-hosted copy in `.exports/site`. Serve directory indexes, including nested routes like `/blog/2025-recap/`. The export includes social images, Markdown, public uploads, RSS, the sitemap and text endpoints. External embeds and remotely hosted media still require network access. Use explicit `.md` paths on static hosting. Apply the supplied `_headers` rules or configure equivalent MIME types.
- `bun run export:content` exports the **local** published release, including Markdown, structured JSON and media, to `.exports/content`.
- `bun run build:node` embeds the selected public snapshot for Nitro. The optional Docker image uses the same input. Rebuild to update it.

```sh
docker build -t dylsteck .
docker run -p 3000:3000 dylsteck
```

© 2026 MIT Licensed
