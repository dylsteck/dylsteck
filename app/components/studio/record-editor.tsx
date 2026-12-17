import { useState } from 'react'
import { isYouTubeId } from '../../content/document'
import type { App } from '../../apps/apps'
import type { MediaItem } from '../../types'

const inputClass =
  'w-full rounded-md border border-neutral-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-neutral-400 dark:border-neutral-800'

async function studioRequest(body: unknown) {
  const response = await fetch('/api/studio', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) throw new Error(data.error || 'Save failed')
}

export function VideoEditor({ video }: { video: MediaItem }) {
  const [id, setId] = useState(video.id)
  const [title, setTitle] = useState(video.title)
  const [date, setDate] = useState(video.date)
  const [description, setDescription] = useState(video.description ?? '')
  const [banner, setBanner] = useState(video.banner)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function save() {
    if (!isYouTubeId(id)) {
      setMessage('That does not look like a YouTube id')
      return
    }
    setSaving(true)
    setMessage('')
    try {
      await studioRequest({
        action: 'save-video',
        originalId: video.id,
        video: { id, title, date, description, banner, type: 'video' },
      })
      window.location.assign(`/studio/video/${id}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed')
      setSaving(false)
    }
  }

  async function remove() {
    if (!confirm(`Delete “${title}”?`)) return
    setSaving(true)
    try {
      await studioRequest({ action: 'delete-video', id: video.id })
      window.location.assign('/studio')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Delete failed')
      setSaving(false)
    }
  }

  return (
    <div className="max-w-xl px-5 py-6">
      <div className="mb-6 flex items-center justify-between">
        <p className="text-xs text-neutral-500">Video</p>
        <a href={`/video/${video.id}`} className="text-xs text-neutral-500 underline">Open on site</a>
      </div>
      <div className="flex flex-col gap-3">
        <Field label="Title" value={title} onChange={setTitle} />
        <Field label="YouTube id" value={id} onChange={setId} mono />
        <Field label="Date" value={date} onChange={setDate} />
        <Field label="Description" value={description} onChange={setDescription} multiline />
        <Field label="Cover image URL" value={banner} onChange={setBanner} />
      </div>
      {banner && <img src={banner} alt="" className="mt-4 aspect-video w-full rounded-lg object-cover" />}
      <Actions saving={saving} message={message} onSave={save} onDelete={remove} />
    </div>
  )
}

export function AppEditor({ app }: { app: App }) {
  const [name, setName] = useState(app.name)
  const [url, setUrl] = useState(app.url)
  const [imageUrl, setImageUrl] = useState(app.imageUrl)
  const [hidden, setHidden] = useState(Boolean(app.hidden))
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    setMessage('')
    try {
      await studioRequest({
        action: 'save-app',
        originalName: app.name,
        app: { name, url, imageUrl, hidden },
      })
      window.location.assign(`/studio/app/${encodeURIComponent(name)}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed')
      setSaving(false)
    }
  }

  async function remove() {
    if (!confirm(`Delete “${name}”?`)) return
    setSaving(true)
    try {
      await studioRequest({ action: 'delete-app', name: app.name })
      window.location.assign('/studio')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Delete failed')
      setSaving(false)
    }
  }

  return (
    <div className="max-w-xl px-5 py-6">
      <div className="mb-6 flex items-center justify-between">
        <p className="text-xs text-neutral-500">App</p>
        <a href={app.url} className="text-xs text-neutral-500 underline">Open link</a>
      </div>
      <div className="flex flex-col gap-3">
        <Field label="Name" value={name} onChange={setName} />
        <Field label="URL" value={url} onChange={setUrl} />
        <Field label="Image URL" value={imageUrl} onChange={setImageUrl} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={hidden} onChange={(event) => setHidden(event.target.checked)} />
          Hide from the feed
        </label>
      </div>
      {imageUrl && <img src={imageUrl} alt="" className="mt-4 h-24 w-24 rounded-lg object-cover" />}
      <Actions saving={saving} message={message} onSave={save} onDelete={remove} />
    </div>
  )
}

function Field({
  label,
  value,
  onChange,
  mono,
  multiline,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  mono?: boolean
  multiline?: boolean
}) {
  return (
    <label className="text-xs text-neutral-500">
      {label}
      {multiline ? (
        <textarea className={`${inputClass} mt-1`} rows={4} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input className={`${inputClass} mt-1 ${mono ? 'font-mono' : ''}`} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  )
}

function Actions({
  saving,
  message,
  onSave,
  onDelete,
}: {
  saving: boolean
  message: string
  onSave: () => void
  onDelete: () => void
}) {
  return (
    <div className="mt-6 flex items-center gap-4">
      <button
        type="button"
        disabled={!import.meta.env.DEV || saving}
        className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-black"
        onClick={onSave}
      >
        {saving ? 'Saving…' : 'Save'}
      </button>
      <button type="button" className="text-xs text-neutral-500" onClick={onDelete} disabled={saving}>
        Delete
      </button>
      {message && <p className="text-xs text-neutral-500">{message}</p>}
    </div>
  )
}
