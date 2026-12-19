FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=oven/bun:1.3.9-alpine /usr/local/bin/bun /usr/local/bin/bun
COPY package.json bun.lock ./
COPY apps/site/package.json apps/site/
COPY apps/studio/package.json apps/studio/
COPY packages/content/package.json packages/content/
COPY packages/ui/package.json packages/ui/
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build:node

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/apps/site/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
