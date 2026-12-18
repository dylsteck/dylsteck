import { baseline } from '@dylsteck/content/baseline'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { getPlatformProxy } from 'wrangler'
import type { Bindings } from './api'

const release = baseline()
const schema = readFileSync('schema.sql', 'utf8')
const sql = (s: string) => "'" + s.replaceAll("'", "''") + "'"
const rows = release.entries.map(
  (e) =>
    'INSERT OR IGNORE INTO drafts VALUES (' + sql(e.key) + ',1,' + sql(JSON.stringify(e)) + ',0);',
)
rows.push("INSERT OR IGNORE INTO releases VALUES ('baseline',null,0,'Initial import');")
if (process.argv.includes('--export')) {
  mkdirSync('../../.wrangler/import', { recursive: true })
  writeFileSync('../../.wrangler/import/seed.sql', schema + '\n' + rows.join('\n'))
  writeFileSync('../../.wrangler/import/live.json', JSON.stringify(release))
} else {
  mkdirSync('dist', { recursive: true })
  const proxy = await getPlatformProxy<Bindings>({
    configPath: 'wrangler.jsonc',
    persist: { path: '../../.wrangler/state/v3' },
  })
  try {
    const { DB, RELEASES } = proxy.env
    if (!(await RELEASES.head('live.json'))) {
      for (const stmt of schema.split(/;\n(?=CREATE|$)/).filter((s) => s.trim()))
        await DB.prepare(stmt).run()
      await DB.batch(rows.map((s) => DB.prepare(s)))
      await RELEASES.put('baseline.json', JSON.stringify(release))
      await RELEASES.put('live.json', JSON.stringify(release), {
        onlyIf: { etagDoesNotMatch: '*' },
      })
    }
  } finally {
    await proxy.dispose()
  }
}
console.log('Studio baseline verified:', release.entries.length, 'entries')
