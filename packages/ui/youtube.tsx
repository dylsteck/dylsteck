export default function YouTube({ id }: { id: string }) {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return <p className="my-6 text-sm text-neutral-500">Add a YouTube id.</p>
  }

  return (
    <div className="my-6 aspect-video">
      <iframe
        loading="lazy"
        className="h-full w-full rounded-lg"
        src={`https://www.youtube.com/embed/${id}`}
        title="YouTube video"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  )
}
