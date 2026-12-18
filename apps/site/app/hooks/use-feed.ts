import useSWR from 'swr'
import { FeedItem } from 'app/lib/feed-types'
import { sortFeedItems } from 'app/lib/feed-utils'

async function fetchFeed(url: string): Promise<FeedItem[]> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error('Failed to fetch feed')
  }
  const data = await response.json() as {items:FeedItem[]}
  return sortFeedItems(data.items || [])
}

export function useFeed() {
  const { data, error } = useSWR('/api/feed', fetchFeed, {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    dedupingInterval: 1000,
  })

  return {
    items: data ?? [],
    isLoading: !data && !error,
    error,
  }
}
