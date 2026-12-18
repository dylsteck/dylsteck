import type { Part } from '@dylsteck/content/model'

// Substitute only text values. Keys, block types and field structure stay fixed.
const slot = /\{\{\s*([\w -]+?)\s*\}\}/g
export function slots(parts: Part[]) {
  const names = new Set<string>()
  for (const part of parts)
    for (const value of Object.values(part)) {
      if (typeof value === 'string') for (const match of value.matchAll(slot)) names.add(match[1])
    }
  return [...names]
}
export function instantiate(parts: Part[], values: Record<string, string>) {
  return parts.map(
    (part) =>
      Object.fromEntries(
        Object.entries(part).map(([key, value]) => [
          key,
          typeof value === 'string'
            ? value.replace(slot, (original, name) =>
                Object.hasOwn(values, name) ? values[name] : original,
              )
            : value,
        ]),
      ) as Part,
  )
}
