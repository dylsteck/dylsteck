import type { Release } from './model'
import type { R2Bucket } from '@cloudflare/workers-types'
import baseline from 'virtual:studio-baseline'
export const publishedBucket = (): R2Bucket | undefined => undefined
export const snapshot = () => baseline as Release
