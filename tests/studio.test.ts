import { describe, expect, test } from 'bun:test'
import { baseline } from '../studio/import'
import { nextRelease, mediaKeys, entrySchema } from '../app/content/model'
import worker from '../studio/worker'
import { api } from '../studio/api'

const release = baseline()
const recap = release.entries.find((e) => e.key === 'post-2025-recap')!
if (recap.kind !== 'post') throw Error('Missing fixture')
describe('Studio releases', () => {
  test('imports the complete library and handles legacy HTML', () => {
    expect(
      ['post', 'video', 'app', 'gallery'].map(
        (k) => release.entries.filter((e) => e.kind === k).length,
      ),
    ).toEqual([41, 13, 9, 6])
    expect(recap.blocks.map((b) => b.type)).toEqual([
      'markdown',
      'cast',
      'markdown',
      'tweet',
      'markdown',
      'gallery',
      'gallery',
    ])
    const parts = release.entries.flatMap((e) => (e.kind === 'post' ? e.blocks : []))
    expect(parts.some((b) => b.type === 'clip')).toBeTrue()
    expect(parts.some((b) => b.type === 'image' && b.width === 65)).toBeTrue()
    expect(JSON.stringify(parts)).not.toContain('<style>')
  })
  test('renames retain the original path without modifying the old release', () => {
    const changed = nextRelease(release, { ...recap, slug: 'new-recap' }, false)
    expect(changed.aliases[recap.slug]).toBe(recap.key)
    expect(release.aliases).toEqual({})
    expect(changed.entries.length).toBe(69)
    expect(
      nextRelease(changed, recap, true).entries.find((e) => e.key === recap.key),
    ).toBeUndefined()
  })
  test('rejects broken dependencies, duplicate paths and unsafe links', () => {
    const gallery = release.entries.find((e) => e.key === '2025-recap-best')!
    expect(() => nextRelease(release, gallery, true)).toThrow('gallery')
    expect(() => nextRelease(release, { ...recap, key: 'copy' }, false)).toThrow('duplicate')
    expect(() => nextRelease(release, { ...recap, cover: 'javascript:alert(1)' }, false)).toThrow(
      'Invalid URL',
    )
    expect(entrySchema.safeParse({ ...recap, blocks: [{ type: 'script' }] }).success).toBeFalse()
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

import { slots, instantiate } from '../studio/patterns'
test('patterns expose named inputs and insert independent copies', () => {
  const template = [
    { type: 'markdown' as const, source: '## {{Title}}\n\n{{ Details }} · {{Title}}' },
  ]
  expect(slots(template)).toEqual(['Title', 'Details'])
  expect(instantiate(template, { Title: 'Recap', Details: '2025' })[0]).toEqual({
    type: 'markdown',
    source: '## Recap\n\n2025 · Recap',
  })
  expect(template[0].source).toContain('{{Title}}')
})
