---
name: dylsteck-component
description: Build or refine a reusable React article component in the dylsteck Bun workspace, including Studio insertion and editing, public rendering, and Markdown. Use for new embeds, recap formats, interactive blocks, or variants of existing components. Ordinary post edits and site navigation are separate tasks.
---

# Build a Studio component

Read the root AGENTS.md. Work from the workspace root. Start with the desired reading experience and the smallest set of fields Dylan needs to edit. Check apps/studio/components.ts for an existing preset and packages/ui/content.tsx for its renderer.

## Decide what to store

- A second layout over the same data can be a preset. Follow Recap list for a gallery variant. Keep the gallery ID and original item order. Omitted layout means the original grid. Preserve shared references so publishing one gallery updates all placements.
- For distinct behavior or data, give the block a stable type. Store serializable props in D1. Keep executable code in the repository. Never evaluate authored JSX, scripts or arbitrary HTML.

## Wire it through

1. Extend the Zod block union in packages/content/model.ts when needed. Accept incomplete drafts, validate required fields, URL protocols, provider IDs and references in validateRelease before publishing. Preserve existing releases with optional fields or explicit defaults. Check mediaKeys for any new upload format. packages/content/registry.ts describes legacy MDX imports only.
2. Build a small renderer under packages/ui and route it through ContentBlock in packages/ui/content.tsx. Use the shared article typography, inherited colors and spacing. Avoid an extra card around every block. Keep links and native controls keyboard accessible. Handle empty content, unavailable embeds, long titles, dark mode and phone widths. Keep the first render deterministic for SSR. A heading should only enter the article outline if the stored content also supports that anchor.
3. Add a named preset, search description and safe starting props in apps/studio/components.ts. Every new component and layout preset must have a labeled preview card in the shared two-column ComponentGrid. Draw a distinct miniature of the rendered layout in apps/studio/component-preview.tsx. Use local SVG, inherited colors and the existing card dimensions. Keep remote requests, live embeds and private draft data out of the preview. In apps/studio/editor.tsx use the existing inspector, Field, Picture and patch helpers as appropriate. Support paste through embed for recognizable provider links. The editor intercepts clicks over the rendered block, so provide equivalent editing controls outside it. Use Preview to test live interactions.
4. Provide readable link or text output in packages/content/markdown.ts. Check the review diff in apps/studio/main.tsx includes meaningful changes. Public rendering and Studio preview must use the same React component. A new dependency belongs to the workspace package that imports it.

## Verify

Add a focused test in apps/studio/tests with a synthetic fixture, plus invalid input and old-data coverage. Run `bun run test`, `bun run check:content`, `bun run studio:build`, `bun run build`, then `bun run typecheck`. The site build generates the route tree. Check both the static export and the Worker when changing how a block loads data.

Verify the same labeled card appears in the Components sidebar and the / picker in light and dark modes. Check that selecting either card inserts the intended preset. Check editing, autosave and reload, desktop and narrow previews, Markdown and any shared references. Use a disposable local draft or isolated Wrangler state. Leave existing drafts and production content untouched. Follow the repo's runtime checks when applicable.

Report the insertion name, editable fields, what was tested and any rollout dependencies. Deploy compatible readers before publishing a new block type. Creating a component does not authorize a deployment or content publication.
