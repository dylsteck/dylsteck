import { createServerFn } from '@tanstack/react-start'
import { feedItems } from './feed.server'
export const loadFeed = createServerFn({ method: 'GET' }).handler(() => feedItems())
