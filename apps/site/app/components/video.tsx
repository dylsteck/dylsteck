import { useEffect } from 'react'
export default function Video({ video }: { video: { id: string; title: string } }) {
  const url = 'https://www.youtube.com/watch?v=' + video.id
  useEffect(() => {
    const timer = setTimeout(() => window.location.replace(url), 500)
    return () => clearTimeout(timer)
  }, [url])
  return (
    <p>
      Redirecting to{' '}
      <a className="underline" href={url}>
        {video.title}
      </a>{' '}
      on YouTube
    </p>
  )
}
