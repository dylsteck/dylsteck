FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/site/package.json apps/site/
COPY apps/studio/package.json apps/studio/
COPY packages/content/package.json packages/content/
COPY packages/ui/package.json packages/ui/
RUN pnpm install --frozen-lockfile --filter @dylsteck/site...
COPY . .
RUN pnpm run build:node

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/apps/site/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
