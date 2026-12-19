# Studio

Run `bun install --frozen-lockfile`. For the real site, run `bun run content:pull` with authenticated Wrangler before the first launch. Otherwise the editor starts with synthetic examples. Start `bun run dev` and `bun run studio` in separate terminals from the repo root. The public site runs at http://localhost:3000 and the editor at http://127.0.0.1:8787. Both initialize the same local Wrangler state on first use. No production credentials are needed. Rebuild the editor with `bun run studio:build` after UI changes.

## Try it with the published snapshot

1. Open **2025 Recap**. The profile icon beside Studio edits the homepage, About page and contact links. Edit a sentence and wait for **Draft saved**. Refresh Studio. The public page still has the previous version.
2. Select text for formatting. Use the gutter plus or type / on a blank line to search for a block. Use the arrow keys and Enter to insert it. Paste a supported social or YouTube link into text. Select an embed to replace it. Drop a photo on a block to insert an image or use Upload in the image controls.
3. Select **Galleries → Best of 2025**. Drag a tile or select it to edit the destination, image, category and position. Review lists posts sharing this gallery. Publishing a gallery updates every live placement. Unpublished gallery revisions stay out of post previews and releases.
4. Open **Components** in the sidebar and select **Recap list**. Choose **Best of 2025** in the inspector.
5. Preview at desktop and phone widths. Select **Review changes**, check the diff and choose **Publish now**. Refresh the local site. History restores an individual checkpoint into a draft or restores the whole public release after confirmation. Manage can take a live entry offline without deleting the draft.

The JSON library export includes private drafts and references to media. Keep it private. Back up R2 objects separately. The last 40 checkpoints and 30 site releases are shown. Originals and previous releases are retained.

## Hosted setup

The Studio Worker has a separate build, login boundary and bindings. Its production entry fails closed without a valid Cloudflare Access JWT. The loopback-only entry in `local.ts` is for Wrangler dev only. Never deploy it.

1. In Cloudflare Zero Trust, configure an email PIN login method or your preferred identity provider. Create a **Self-hosted** Access application for the whole hostname `studio.dylansteck.com`. Add an **Allow** policy with **Include → Emails** set to your exact address. Avoid broader allow and bypass rules. Record the application audience and team domain.
2. Build with `bun run studio:build`. Deploy the unbound Worker with `bun run studio:deploy` before configuring the first route. Set `ACCESS_ISSUER` (https://TEAM.cloudflareaccess.com without trailing slash), `ACCESS_AUD` and `OWNER_EMAIL` as Worker secrets using `cd apps/studio && bunx wrangler secret put NAME`. Never commit values.
3. Once the policy is active, configure the custom domain in the Studio Wrangler config under routes and deploy. Leave workers.dev and version URLs disabled. Verify anonymous requests to /, /api/library and /media paths all go through Access, then check the authenticated library. The public Worker has a separate deploy workflow on main.
4. Before changing a block type, update the schema in packages/content/model.ts, shared renderer in packages/ui/content.tsx, Markdown output in packages/content/markdown.ts and controls in apps/studio/editor.tsx. Deploy compatible readers before allowing new content.

## Data and recovery

D1 stores drafts and checkpoints. Autosave checks the previous version. Publishing validates one entry against the current release, copies new media, writes changed articles and their referenced galleries under content hashes, and writes a versioned index. A conditional write to `live.json` promotes the release. It includes a complete archive and points at the index in R2 metadata. A conflicting writer has to reload and review again. Restore creates another release with a fresh ID. The public Worker can read only the published bucket. Deploy compatible readers before publishing new component types.

Older snapshots load through the full release reader. The initial public profile lives in `profile-v1.json` until included in a release. Its first edit creates a D1 draft. The Worker reads the release ETag, shares one catalog within each request and caches public responses by deployment, release, URL and representation. Private Studio responses use no-store.

### Backups

- Run `bun run backup` for local data or `bun run backup --remote` for hosted data. Pause editing and publishing during capture because D1 and R2 are independent. The archive includes private drafts, checkpoints, releases and both buckets. Keep the ignored `.backups/studio-*` directory private and copy it to protected storage.
- Run `bun run restore:local .backups/studio-EXAMPLE` with the printed directory. This checks hashes, imports the three tables into a fresh local database and verifies row counts and each restored object. The printed path is a separate Wrangler persistence directory. Existing local and hosted state stay intact.
- Run `bun run content:pull --local` to select the local public release, then `bun run export:static` to render it. Use `bun run content:pull` for the hosted release. The build uses the last pull, so pull again after publication. Never copy a private backup into `.content`.
- For fresh staging only, `bun run --cwd apps/studio seed --export` generates SQL and a public JSON snapshot under `.wrangler/import`. Import into an empty D1 database and copy the snapshot to both `live.json` and `<release-id>.json` in a new releases bucket. Copy associated media to both buckets. Never overwrite an active release during deployment.

## Components

In a post, select a component in the **Components** tab to append it. Use **+** or **/** to insert at a specific position. Search for Tweet, YouTube, Video or Recap list. For a recap, select a gallery such as Best of 2025. Change Layout to switch between the original grid and linked list without changing the gallery itself.

To add behavior, ask a coding agent to use the [component skill](../../.agents/skills/dylsteck-component/SKILL.md). For example, `$dylsteck-component Build a reading list using an existing gallery, grouped by category. Preserve the order within each category.`
