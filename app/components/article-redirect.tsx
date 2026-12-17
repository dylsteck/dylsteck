import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

export default function ArticleRedirect({ id }: { id: string }) {
  const navigate = useNavigate()

  useEffect(() => {
    navigate({ to: '/blog/$id', params: { id }, replace: true })
  }, [id, navigate])

  return (
    <p>
      Redirecting to{' '}
      <Link className="underline" to="/blog/$id" params={{ id }}>
        this post
      </Link>
    </p>
  )
}
