import type { Component } from './components'
import type { Part } from '@dylsteck/content/model'

// Illustrate the layout without loading remote posts, images or video players.
function Landscape() {
  return (
    <>
      <rect width="84" height="48" rx="5" fill="#a2c5e0" />
      <circle cx="62" cy="13" r="6" fill="#fff3d4" />
      <path d="M0 35 24 13 51 38 68 24 84 36V43Q84 48 79 48H5Q0 48 0 43Z" fill="#658ca7" />
      <path d="M0 40 17 31 36 38 58 27 84 41V43Q84 48 79 48H5Q0 48 0 43Z" fill="#38596e" />
    </>
  )
}

function Lines({ width = 72 }: { width?: number }) {
  return (
    <g opacity=".38">
      <rect width={width} height="3" rx="1.5" />
      <rect y="7" width={width * 0.94} height="3" rx="1.5" />
      <rect y="14" width={width * 0.63} height="3" rx="1.5" />
    </g>
  )
}

function Illustration({ block }: { block: Part }) {
  switch (block.type) {
    case 'markdown':
      return (
        <g transform="translate(24 16)">
          <text y="15" fontSize="19" fontWeight="600" letterSpacing="-1">
            Aa
          </text>
          <g transform="translate(0 22)">
            <Lines />
          </g>
        </g>
      )
    case 'image':
      return (
        <g transform="translate(18 12)">
          <Landscape />
        </g>
      )
    case 'tweet':
    case 'cast':
      return (
        <g transform="translate(17 10)">
          <rect width="86" height="52" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <circle cx="15" cy="15" r="7" fill={block.type === 'cast' ? '#9975d6' : '#73a5ca'} />
          <rect x="26" y="11" width="25" height="3" rx="1.5" />
          <rect x="26" y="17" width="16" height="2" rx="1" opacity=".4" />
          {block.type === 'tweet' ? (
            <path
              transform="translate(68 9)"
              d="M0 0H3.7L7 4.5 11 0H12.5L7.7 5.4 13 13H9.3L5.6 7.8 1 13H-.5L5 6.9ZM2 1 10 12H11L3 1Z"
              fillRule="evenodd"
            />
          ) : (
            <path
              transform="translate(65 9)"
              fill="#8b63ce"
              d="M1 0H13V3H15L14 6H13V12H14V13H10V8A3 3 0 0 0 4 8V13H0V12H1V6H0L-1 3H1Z"
            />
          )}
          <g transform="translate(8 27)">
            <Lines width={70} />
          </g>
        </g>
      )
    case 'youtube':
    case 'clip':
      return (
        <g transform="translate(18 12)">
          {block.type === 'youtube' ? (
            <>
              <rect width="84" height="48" rx="5" fill="#202124" />
              <rect x="27" y="14" width="30" height="20" rx="6" fill="#f22" />
            </>
          ) : (
            <>
              <Landscape />
              <circle cx="42" cy="24" r="11" fill="#1119" />
              <rect x="6" y="42" width="72" height="2" rx="1" fill="#fff6" />
              <rect x="6" y="42" width="28" height="2" rx="1" fill="white" />
            </>
          )}
          <path d="M39 19 47 24 39 29Z" fill="white" />
        </g>
      )
    case 'gallery':
      return block.layout === 'list'
        ? [16, 32, 48].map((y, i) => (
            <g key={y} transform={`translate(19 ${y})`}>
              <rect y="2" width={48 - i * 6} height="4" rx="2" opacity=".7" />
              <rect x="65" y="2" width="17" height="4" rx="2" opacity=".28" />
              {i < 2 && <rect y="11" width="82" height="1" opacity=".15" />}
            </g>
          ))
        : [0, 1, 2, 3].map((i) => (
            <g
              key={i}
              transform={`translate(${18 + (i % 2) * 44} ${11 + Math.floor(i / 2) * 27}) scale(.47)`}
            >
              <Landscape />
              <rect
                width="84"
                height="48"
                rx="5"
                opacity=".38"
                fill={['transparent', '#eca46c', '#739b76', '#ada1ce'][i]}
              />
            </g>
          ))
    case 'comparison':
      return [0, 1].map((i) => (
        <g key={i} transform={`translate(${14 + i * 48} 14)`}>
          <rect width="44" height="44" rx="5" fill="var(--bg)" stroke="var(--line)" />
          <rect x="6" y="9" width={i ? 15 : 21} height="4" rx="2" />
          <g transform="translate(6 19)">
            <Lines width={32} />
          </g>
        </g>
      ))
  }
}

export function ComponentPreview({ block }: { block: Part }) {
  return (
    <svg className="component-preview" aria-hidden="true" viewBox="0 0 120 72" fill="currentColor">
      <Illustration block={block} />
    </svg>
  )
}

export function ComponentGrid({
  items,
  select,
  current,
  highlight,
}: {
  items: Component[]
  select?: (block: Part) => void
  current?: number
  highlight?: (index: number) => void
}) {
  return (
    <div className="component-grid">
      {items.map(({ name, description, block }, index) => (
        <button
          key={name}
          title={select ? description : 'Open a post to insert components'}
          className={current === index ? 'current' : undefined}
          disabled={!select}
          onMouseMove={() => highlight?.(index)}
          onClick={() => select?.(block)}
        >
          <ComponentPreview block={block} />
          <span>{name}</span>
        </button>
      ))}
    </div>
  )
}
