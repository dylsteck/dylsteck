import type { R2Bucket } from '@cloudflare/workers-types'
import { articleDocument, releaseIndex, withProfile, type Index } from '@dylsteck/content/release'
import type { Profile, Release } from '@dylsteck/content/model'

// Backward compatibility for the initial imported release and its checkpoints.
export async function hydrate(bucket: R2Bucket, release: Release) {
  if (release.entries.some((e) => e.kind === 'profile')) return release
  return withProfile(release, await (await bucket.get('profile-v1.json'))?.json<Profile>())
}

export async function stage(bucket: R2Bucket, next: Release, previousIndex?: string) {
  const previous = previousIndex ? await (await bucket.get(previousIndex))?.json<Index>() : null
  const documents: Record<string, string> = Object.create(null)
  // Hash the expanded document so gallery edits also rebuild dependent posts.
  const posts = next.entries.filter((e) => e.kind === 'post')
  for (let start = 0; start < posts.length; start += 4) {
    await Promise.all(
      posts.slice(start, start + 4).map(async (post) => {
        const data = JSON.stringify(articleDocument(post, next.entries))
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data))
        const key =
          'documents/' +
          Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('') +
          '.json'
        documents[post.slug] = key
        if (previous?.documents[post.slug] !== key) await bucket.put(key, data)
      }),
    )
  }
  const key = 'indexes/' + next.id + '.json'
  await bucket.put(key, JSON.stringify({ ...releaseIndex(next), documents }))
  return key
}
