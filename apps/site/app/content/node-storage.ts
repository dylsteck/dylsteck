import type { Release } from '@dylsteck/content/model'
import type { R2Bucket } from '@cloudflare/workers-types'
import baseline from 'virtual:studio-baseline'
export const publishedBucket = (): R2Bucket | undefined => undefined
export const snapshot = () => baseline as Release

export const scheduleCacheWrite = (work: Promise<void>) => void work
