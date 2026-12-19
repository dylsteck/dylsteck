import { expect, test } from 'vitest'
import { sample } from '@dylsteck/content/baseline'
import { stage } from '../publish'
import type { R2Bucket } from '@cloudflare/workers-types'

test('stage reuses unchanged posts and rebuilds dependent galleries', async () => {
  const data = new Map<string, string>()
  const bucket = {
    put: async (k: string, v: string) => data.set(k, v),
    get: async (k: string) => ({ json: async () => JSON.parse(data.get(k)!) }),
  } as unknown as R2Bucket
  const release = sample()
  const first = await stage(bucket, release)
  const second = await stage(bucket, { ...release, id: 'second' }, first)
  expect(data.size).toBe(3)
  const gallery = release.entries.find((e) => e.kind === 'gallery')!
  gallery.items[0].title = 'Updated'
  const third = await stage(bucket, { ...release, id: 'third' }, second)
  expect(data.size).toBe(5)
  expect(data.get(JSON.parse(data.get(third)!).documents.example)).toContain('Updated')
  expect(data.get(JSON.parse(data.get(first)!).documents.example)).not.toContain('Updated')
})
