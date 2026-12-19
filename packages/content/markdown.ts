import type { Release, Part } from './model'

export function markdown(blocks: Part[], entries: Release['entries']) {
  return blocks
    .map((b) => {
      switch (b.type) {
        case 'markdown':
          return b.source
        case 'image':
          return '![' + b.alt + '](' + b.url + ')' + (b.caption ? '\n\n' + b.caption : '')
        case 'clip':
          return '[Video](' + b.url + ')'
        case 'cast':
          return '[Cast](' + b.url + ')'
        case 'tweet':
          return '[Tweet](https://x.com/x/status/' + b.id + ')'
        case 'youtube':
          return '[Video](https://www.youtube.com/watch?v=' + b.id + ')'
        case 'comparison':
          return (
            (b.beforeLabel || 'Before') +
            ': ' +
            b.before +
            '\n\n' +
            (b.afterLabel || 'After') +
            ': ' +
            b.after
          )
        case 'gallery': {
          const g = entries.find((e) => e.kind === 'gallery' && e.key === b.id)
          return g?.kind === 'gallery'
            ? [
                g.title,
                g.description,
                ...g.items.map((i) => '- [' + i.title + '](' + i.url + ')'),
              ].join('\n')
            : ''
        }
      }
    })
    .join('\n\n')
}
