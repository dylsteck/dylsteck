import { describe, expect, test } from 'vitest'
import { baseline } from '@dylsteck/content/baseline'
import { entrySchema, nextRelease } from '@dylsteck/content/model'
import { markdown } from '@dylsteck/content/markdown'
import { componentName, components, findComponents } from '../components'

const live = baseline()
const post = live.entries.find((e) => e.key === 'post-2025-recap')
const picks = live.entries.find((e) => e.key === '2025-recap-best')
if (post?.kind !== 'post' || picks?.kind !== 'gallery') throw Error('Missing recap fixtures')

describe('Component library', () => {
  test('sidebar and picker search names and descriptions', () => {
    expect(findComponents('  TWITTER ').map((c) => c.name)).toEqual(['Tweet'])
    expect(findComponents('yearly').map((c) => c.name)).toEqual(['Recap list'])
    expect(findComponents('')).toEqual(components)
    expect(findComponents('template')).toEqual([])
  })

  test.each(components)('$name has valid, identifiable draft defaults', ({ name, block }) => {
    const draft = { ...post, blocks: [block] }
    expect(entrySchema.parse(draft)).toEqual(draft)
    expect(componentName(block)).toBe(name)
  })

  test('list and grid share gallery data, order and publication checks', () => {
    const grid = post.blocks.find((b) => b.type === 'gallery' && b.id === picks.key)
    if (grid?.type !== 'gallery') throw Error('Missing gallery')
    expect(componentName(grid)).toBe('Gallery')
    const list = { ...grid, layout: 'list' as const }
    const draft = { ...post, blocks: [list] }
    expect(entrySchema.parse(draft)).toEqual(draft)
    expect(componentName(list)).toBe('Recap list')
    const updated = nextRelease(live, draft, false)
    expect(markdown([list], updated.entries)).toEqual(markdown([grid], live.entries))
    expect(markdown([list], updated.entries).split('\n').slice(2)).toEqual(
      picks.items.map((item) => '- [' + item.title + '](' + item.url + ')'),
    )
    expect(() => nextRelease(updated, picks, true)).toThrow('Publish the referenced gallery')
    expect(entrySchema.safeParse({ ...draft, blocks: [{ ...list, layout: 'bad' }] }).success).toBe(
      false,
    )
  })
})
