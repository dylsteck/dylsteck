export default function Comparison({
  before,
  after,
  beforeLabel,
  afterLabel,
}: {
  before: string
  after: string
  beforeLabel?: string
  afterLabel?: string
}) {
  return (
    <div className="my-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
        <p className="mb-2 text-xs text-neutral-500">{beforeLabel || 'Before'}</p>
        <p>{before}</p>
      </div>
      <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
        <p className="mb-2 text-xs text-neutral-500">{afterLabel || 'After'}</p>
        <p>{after}</p>
      </div>
    </div>
  )
}
