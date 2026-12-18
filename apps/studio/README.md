# Studio

Run `pnpm install`, then `pnpm run dev` and `pnpm run studio` in separate terminals from the repo root. The public site runs at http://localhost:3000 and the editor at http://127.0.0.1:8787. Both initialize the same local Wrangler state on first use. No production credentials are needed. Rebuild the editor with `pnpm run studio:build` after UI changes.

## Try it

1. Open **2025 Recap**. Edit a sentence and wait for **Draft saved**. Refresh Studio. The public page still has the previous version.
2. Select text for formatting. Use the gutter plus or type / on a blank line to search for a block. Use the arrow keys and Enter to insert it. Paste a supported social or YouTube link into text. Select an embed to replace it. Drop a photo on a block to insert an image or use Upload in the image controls.
3. Select **Galleries → Best of 2025**. Drag a tile or select it to edit the destination, image, category and position. Review lists posts sharing this gallery. Publishing a gallery updates every live placement. Unpublished gallery revisions stay out of post previews and releases.
4. Under **Templates**, combine blocks and use names like `{{Title}}` and `{{Summary}}` in the text. Insert the template from Components and fill the fields. Each insertion is an independent copy. Click the six-dot handle on an existing block and choose **Save as template** for a consecutive selection.
5. Preview at desktop and phone widths. Select **Review changes**, check the diff and choose **Publish now**. Refresh the local site. History restores an individual checkpoint into a draft or restores the whole public release after confirmation. Manage can take a live entry offline without deleting the draft.

The JSON library export includes private drafts and references to media. Keep it private. Back up R2 objects separately. The last 40 checkpoints and 30 site releases are shown. Originals and previous releases are retained.

## Hosted setup

The Studio Worker has a separate build, login boundary and bindings. Its production entry fails closed without a valid Cloudflare Access JWT. The loopback-only entry in `local.ts` is for Wrangler dev only. Never deploy it.

1. In Cloudflare Zero Trust, configure an email PIN login method or your preferred identity provider. Create a **Self-hosted** Access application for the whole hostname `studio.dylansteck.com`. Add an **Allow** policy with **Include → Emails** set to your exact address. Avoid broader allow and bypass rules. Record the application audience and team domain.
2. Build with `pnpm run studio:build`. Deploy the unbound Worker with `pnpm run studio:deploy` before configuring the first route. Set `ACCESS_ISSUER` (https://TEAM.cloudflareaccess.com without trailing slash), `ACCESS_AUD` and `OWNER_EMAIL` as Worker secrets using `pnpm --filter @dylsteck/studio exec wrangler secret put NAME`. Never commit values.
3. Once the policy is active, configure the custom domain in the Studio Wrangler config under routes and deploy. Leave workers.dev and version URLs disabled. Verify anonymous requests to /, /api/library and /media paths all go through Access, then check the authenticated library. The public Worker has a separate deploy workflow on main.
4. Before changing a block type, update the schema in packages/content/model.ts, shared renderer in packages/ui/content.tsx, Markdown output in packages/content/markdown.ts and controls in apps/studio/editor.tsx. Deploy compatible readers before allowing new content.

## Data

The production D1 database and two private buckets named in the configs have been initialized. **Do not overwrite live.json during normal deploys.** For a fresh environment only, generate import files with `pnpm --filter @dylsteck/studio seed --export`. Apply .wrangler/import/seed.sql to an empty D1 database. Upload .wrangler/import/live.json as both baseline.json and live.json to its empty releases bucket. Use independent bindings for staging. The checkout includes the original public records to bootstrap local development and the optional offline Node build. Keep new drafts out of Git.

D1 stores working entries and immutable checkpoints. Saves compare the expected version. The editor composes one selected draft with the last published entries, validates references, copies newly referenced images, archives the new snapshot and conditionally replaces live.json using the previous ETag. A stale base requires review. The public Worker reads that one object and serves only media in its manifest. Release IDs in R2 identify the active state if D1 logging fails after promotion. No publication triggers a build or a GitHub write.

The Node image uses a build-time baseline. It has no live Cloudflare bindings. Remote assets are still external. The site uses a single full-library snapshot per request while the library remains small. Split this into an index and hashed documents if the library grows significantly.

## Components and templates

In a post, **Components** appends to the end. Use **+** or **/** to insert at a specific position. Search for Tweet, YouTube, Video or Recap list. For a recap, select a gallery such as Best of 2025. Change Layout to switch between the original grid and linked list without changing the gallery itself.

A template is a reusable group of components. Save one when you want the same structure in several posts. Insertions are independent copies, but gallery references still point to the same shared records.

To add behavior, ask a coding agent to use the [component skill](../../.agents/skills/dylsteck-component/SKILL.md). For example, `$dylsteck-component Build a reading list using an existing gallery, grouped by category. Preserve the order within each category.`
