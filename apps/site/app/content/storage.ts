import { env, waitUntil } from 'cloudflare:workers'
import type { R2Bucket } from '@cloudflare/workers-types'
export const publishedBucket = () => (env as unknown as { RELEASES: R2Bucket }).RELEASES
export const snapshot = () => undefined

export const scheduleCacheWrite = (work: Promise<void>) => waitUntil(work)
