import type { Collection } from '@dylsteck/content/model'

export default function RecapList({ item }: { item?: Collection }) {
  if (!item) return <p>Choose a gallery for your recap list</p>
  return (
    <section className="my-6" aria-label={item.title}>
      <h3 className="text-xl font-semibold">{item.title}</h3>
      {item.description && <p>{item.description}</p>}
      <ul className="list-none! pl-0!">
        {item.items.map(({ title, type, url }, index) => (
          <li key={index} className="border-b border-current/10">
            <a className="flex items-baseline justify-between gap-4 py-3" href={url}>
              <span className="min-w-0 wrap-anywhere">{title}</span>
              <span className="shrink-0 text-sm opacity-75">{type}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
