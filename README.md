# dylsteck

![dylansteck.com homepage as of November 2026](https://i.imgur.com/Ku3tYkL.png)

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

Use Node 22.13+ and the pnpm version pinned in the root package manifest. Run commands from the repository root.

- `apps/site` serves the public site from published R2 releases.
- `apps/studio` runs the private editor and handles D1 drafts and media.
- `packages/content` contains the schema, Markdown tools and original public import fixtures.
- `packages/ui` contains the article renderer, embeds, galleries and shared styles.

## Development

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm run dev
```

## Studio

Run `pnpm run studio` in another terminal. Open [Studio](http://127.0.0.1:8787) to edit and [the site](http://localhost:3000) to see locally published changes. Both share local Wrangler state. [Studio setup and publishing](apps/studio/README.md) covers Access, data import, media and rollback.

## Verification

Run `pnpm test`, `pnpm check:content`, `pnpm studio:build`, `pnpm build` and `pnpm typecheck`. Build the site before typechecking on a fresh checkout to generate the route tree.

## Deployment

Primary host is [Cloudflare Workers](https://developers.cloudflare.com/workers/):

```sh
pnpm run deploy
```

Pushes to `main` also deploy via `.github/workflows/deploy.yml` (needs a `CLOUDFLARE_API_TOKEN` repo secret with Workers edit permission). Custom domains `dylansteck.com` and `www.dylansteck.com` are declared in `apps/site/wrangler.jsonc`. Deploy Studio independently with `pnpm run studio:deploy` after configuring Access.

There's still a `Dockerfile` at the repo root for optional self-hosting (e.g. on [Coolify](https://coolify.io)). It builds the Nitro Node target and serves on port 3000:

```sh
docker build -t dylsteck .
docker run -p 3000:3000 dylsteck
```

© 2026 MIT Licensed
