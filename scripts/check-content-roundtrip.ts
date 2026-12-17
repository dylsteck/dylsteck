import fs from 'node:fs'
import path from 'node:path'
import { serializeBlocks } from '../app/content/blocks'
import { parsePostFile, serializePostFile } from '../app/content/document'

const dir = path.resolve('app/blog/posts')
const files = fs.readdirSync(dir).filter((file) => file.endsWith('.md'))
let failed = 0

for (const file of files) {
  const source = fs.readFileSync(path.join(dir, file), 'utf8')
  const parsed = parsePostFile(source)
  if (serializeBlocks(parsed.blocks).trim() !== parsed.content) {
    failed += 1
    console.error(`${file}: block slices do not rebuild the body`)
  }
  const serialized = serializePostFile(
    parsed.metadata,
    parsed.blocks,
    parsed.frontmatterRaw,
    source,
  )
  if (serialized !== source) {
    failed += 1
    console.error(`${file}: serialize does not match the file`)
    const limit = Math.min(source.length, serialized.length)
    for (let i = 0; i < limit; i++) {
      if (source[i] !== serialized[i]) {
        console.error('first difference at', i, JSON.stringify(source.slice(i, i + 40)), JSON.stringify(serialized.slice(i, i + 40)))
        break
      }
    }
    if (source.length !== serialized.length) {
      console.error('length', source.length, serialized.length)
    }
  }
}

if (failed > 0) {
  console.error(`${failed} round-trip failure(s)`)
  process.exit(1)
}

console.log(`round-trip ok for ${files.length} posts`)
