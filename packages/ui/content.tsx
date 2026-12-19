import React from 'react'
import Markdown from 'react-markdown'
import { slugify } from '@dylsteck/content/headings'
import type { Part, Collection } from '@dylsteck/content/model'
import Gallery from './gallery'
import RecapList from './recap-list'
import Comparison from './comparison'
import YouTube from './youtube'
import Tweet from './tweet'
import Cast from './cast'

function plain(children: React.ReactNode): string {
  return React.Children.toArray(children)
    .map((child) =>
      React.isValidElement<{ children?: React.ReactNode }>(child)
        ? plain(child.props.children)
        : String(child),
    )
    .join('')
}
function heading(level: number) {
  return ({ children }: { children?: React.ReactNode }) => {
    const id = slugify(plain(children))
    return React.createElement(
      'h' + level,
      { id, className: 'scroll-mt-24' },
      <a href={'#' + id} className="anchor" aria-label="Link to section" />,
      children,
    )
  }
}
const components = {
  h1: heading(1),
  h2: heading(2),
  h3: heading(3),
  h4: heading(4),
  h5: heading(5),
  h6: heading(6),
}
export function ContentBlock({ block: b, galleries }: { block: Part; galleries: Collection[] }) {
  switch (b.type) {
    case 'markdown':
      return (
        <Markdown skipHtml components={components}>
          {b.source}
        </Markdown>
      )
    case 'image':
      return b.url ? (
        <figure>
          <img
            loading="lazy"
            decoding="async"
            src={b.url}
            alt={b.alt}
            style={{ width: b.width ? b.width + '%' : undefined }}
            className="rounded-lg"
          />
          {b.caption && <figcaption className="text-center text-sm">{b.caption}</figcaption>}
        </figure>
      ) : (
        <p>Choose an image</p>
      )
    case 'clip':
      return <video preload="metadata" src={b.url || undefined} controls />
    case 'comparison':
      return <Comparison {...b} />
    case 'gallery': {
      const item = galleries.find((g) => g.key === b.id)
      return b.layout === 'list' ? <RecapList item={item} /> : <Gallery item={item} />
    }
    case 'cast':
      return /^https:\/\/(?:www\.)?(?:farcaster\.xyz|warpcast\.com)\//.test(b.url) ? (
        <Cast url={b.url} />
      ) : (
        <p>Paste a Cast URL</p>
      )
    case 'tweet':
      return b.id ? <Tweet id={b.id} /> : <p>Paste a Tweet URL</p>
    case 'youtube':
      return <YouTube id={b.id} />
  }
}
