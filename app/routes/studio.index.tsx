import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import StudioList from '../components/studio/list'
import { slugifyTitle, todayISO } from '../content/document'

export const Route = createFileRoute('/studio/')({
  component: StudioIndex,
})

async function studioRequest(body: unknown) {
  const response = await fetch('/api/studio', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) throw new Error(data.error || 'Save failed')
}

function StudioIndex() {
  return (
    <>
      <div className="md:hidden">
        <StudioList />
      </div>
      <NewEntry />
    </>
  )
}

function NewEntry() {
  const [kind, setKind] = useState<'post' | 'video' | 'app'>('post')
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [url, setUrl] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function create() {
    setSaving(true)
    setMessage('')
    try {
      if (kind === 'post') {
        const id = slug || slugifyTitle(title)
        await studioRequest({ action: 'create-post', id, title })
        window.location.assign(`/studio/post/${id}`)
        return
      }
      if (kind === 'video') {
        await studioRequest({
          action: 'save-video',
          originalId: slug,
          video: {
            id: slug,
            title,
            date: new Date(`${todayISO()}T00:00:00`).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            }),
            description: '',
            banner: '',
            type: 'video',
          },
        })
        window.location.assign(`/studio/video/${slug}`)
        return
      }
      await studioRequest({
        action: 'save-app',
        originalName: title,
        app: { name: title, url, imageUrl },
      })
      window.location.assign(`/studio/app/${encodeURIComponent(title)}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not create that')
      setSaving(false)
    }
  }

  return (
    <div className="max-w-xl px-5 py-6">
      <h1 className="text-lg font-medium tracking-tight">New</h1>
      <p className="mt-2 text-sm leading-6 text-neutral-500">
        Posts, videos, and apps share one library. A post is markdown plus blocks. Saving writes the file, and the live site picks it up on the next deploy.
      </p>
      <div className="mt-6 flex gap-3 text-sm">
        {(['post', 'video', 'app'] as const).map((item) => (
          <button
            key={item}
            type="button"
            className={kind === item ? 'font-medium' : 'text-neutral-500'}
            onClick={() => setKind(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-3">
        <label className="text-xs text-neutral-500">
          {kind === 'app' ? 'Name' : 'Title'}
          <input
            className="mt-1 w-full rounded-md border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-neutral-400 dark:border-neutral-800"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        {kind !== 'app' && (
          <label className="text-xs text-neutral-500">
            {kind === 'video' ? 'YouTube id' : 'Slug'}
            <input
              className="mt-1 w-full rounded-md border border-neutral-200 bg-transparent px-3 py-2 font-mono text-sm outline-none focus:border-neutral-400 dark:border-neutral-800"
              value={slug}
              placeholder={kind === 'post' ? slugifyTitle(title) : ''}
              onChange={(event) => setSlug(event.target.value)}
            />
          </label>
        )}
        {kind === 'app' && (
          <>
            <label className="text-xs text-neutral-500">
              URL
              <input
                className="mt-1 w-full rounded-md border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-neutral-400 dark:border-neutral-800"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
            </label>
            <label className="text-xs text-neutral-500">
              Image URL
              <input
                className="mt-1 w-full rounded-md border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-neutral-400 dark:border-neutral-800"
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
              />
            </label>
          </>
        )}
      </div>
      <button
        type="button"
        disabled={!import.meta.env.DEV || saving}
        className="mt-5 rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-black"
        onClick={create}
      >
        {saving ? 'Creating…' : 'Create'}
      </button>
      {message && <p className="mt-3 text-xs text-neutral-500">{message}</p>}
    </div>
  )
}
