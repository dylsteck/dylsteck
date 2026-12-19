import { describe, expect, test } from 'vitest'
import { sample } from '@dylsteck/content/baseline'
import { nextRelease, mediaKeys, entrySchema } from '@dylsteck/content/model'
import worker from '../worker'
import { api } from '../api'

const release = sample()
const recap = release.entries.find((e) => e.key === 'post-example')!
if (recap.kind !== 'post') throw Error('Missing fixture')
describe('Studio releases', () => {
  test('protects the singleton profile', () => {
    const profile = release.entries.find((e) => e.kind === 'profile')!
    expect(() => nextRelease(release, profile, true)).toThrow('profile')
  })
  test('renames retain the original path without modifying the old release', () => {
    const changed = nextRelease(release, { ...recap, slug: 'new-recap' }, false)
    expect(changed.aliases[recap.slug]).toBe(recap.key)
    expect(release.aliases).toEqual({})
    expect(changed.entries.length).toBe(release.entries.length)
    expect(
      nextRelease(changed, recap, true).entries.find((e) => e.key === recap.key),
    ).toBeUndefined()
  })
  test('rejects broken dependencies, duplicate paths and unsafe links', () => {
    const gallery = release.entries.find((e) => e.key === 'picks')!
    expect(() => nextRelease(release, gallery, true)).toThrow('gallery')
    expect(() => nextRelease(release, { ...recap, key: 'copy' }, false)).toThrow('duplicate')
    expect(() => nextRelease(release, { ...recap, cover: 'javascript:alert(1)' }, false)).toThrow(
      'Invalid URL',
    )
    expect(entrySchema.safeParse({ ...recap, blocks: [{ type: 'script' }] }).success).toBe(false)
  })
  test('only attached upload IDs enter the media list', () => {
    const name = crypto.randomUUID() + '.jpg'
    expect(mediaKeys([{ ...recap, cover: '/media/' + name }])).toEqual([name])
  })
  test('a direct request cannot bypass Access', async () => {
    for (const domain of ['studio.dylansteck.com', 'fake.workers.dev']) {
      const res = await worker.fetch(new Request('https://' + domain + '/api/library'), {} as never)
      expect(res.status).toBe(403)
    }
  })
  test('rejects cross-origin writes before reading storage', async () => {
    const res = await api(
      new Request('https://studio.dylansteck.com/api/save', {
        method: 'POST',
        headers: { Origin: 'https://other.example', 'X-Studio': '1' },
      }),
      {} as never,
    )
    expect(res.status).toBe(403)
  })
})
