import { Link, ClientOnly } from '@tanstack/react-router'
import { MDXRemote } from 'next-mdx-remote'
import type { MDXRemoteSerializeResult } from 'next-mdx-remote'
import { highlight } from 'sugar-high'
import React from 'react'
import { slugify } from '../lib/headings'
import Image from './image'
import Gallery from './gallery'
import TweetComponent from './tweet'
import Cast from './cast'
import YouTube from './youtube'
import Comparison from './comparison'

function Table({ data }) {
  let headers = data.headers.map((header, index) => (
    <th key={index}>{header}</th>
  ))
  let rows = data.rows.map((row, index) => (
    <tr key={index}>
      {row.map((cell, cellIndex) => (
        <td key={cellIndex}>{cell}</td>
      ))}
    </tr>
  ))

  return (
    <table>
      <thead>
        <tr>{headers}</tr>
      </thead>
      <tbody>{rows}</tbody>
    </table>
  )
}

function CustomLink(props) {
  let href = props.href

  if (href.startsWith('/')) {
    return (
      <Link to={href} {...props}>
        {props.children}
      </Link>
    )
  }

  if (href.startsWith('#')) {
    return <a {...props} />
  }

  return <a target="_blank" rel="noopener noreferrer" {...props} />
}

function RoundedImage(props) {
  return (
    <div className="flex justify-center my-6">
      <Image alt={props.alt} className="rounded-lg" {...props} />
    </div>
  )
}

function Code({ children, ...props }) {
  let codeHTML = highlight(children)
  return <code dangerouslySetInnerHTML={{ __html: codeHTML }} {...props} />
}

function headingText(children: React.ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children)
  }
  if (Array.isArray(children)) {
    return children.map(headingText).join('')
  }
  if (children && typeof children === 'object' && 'props' in children) {
    return headingText(
      (children as { props?: { children?: React.ReactNode } }).props?.children
    )
  }
  return ''
}

function createHeading(level) {
  const Heading = ({ children }) => {
    let slug = slugify(headingText(children))
    return React.createElement(
      `h${level}`,
      { id: slug, className: 'scroll-mt-24' },
      [
        React.createElement('a', {
          href: `#${slug}`,
          key: `link-${slug}`,
          className: 'anchor',
        }),
      ],
      children
    )
  }

  Heading.displayName = `Heading${level}`

  return Heading
}

const components = {
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),
  Image: RoundedImage,
  a: CustomLink,
  code: Code,
  Table,
  Gallery,
  Tweet: TweetComponent,
  Cast,
  YouTube,
  Comparison,
}

export function CustomMDX({ source }: { source: MDXRemoteSerializeResult }) {
  return (
    <ClientOnly fallback={null}>
      <MDXRemote {...source} components={components} />
    </ClientOnly>
  )
}
