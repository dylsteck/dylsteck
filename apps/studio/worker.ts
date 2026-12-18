import { createRemoteJWKSet, jwtVerify } from 'jose'
import { api, type Bindings } from './api'

type Env = Bindings & {
  ASSETS: { fetch: (r: Request) => Promise<Response> }
  ACCESS_ISSUER: string
  ACCESS_AUD: string
  OWNER_EMAIL: string
}
let keys: ReturnType<typeof createRemoteJWKSet> | undefined

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url)
    const token = request.headers.get('Cf-Access-Jwt-Assertion')
    const deny = () =>
      new Response('Access required', { status: 403, headers: { 'Cache-Control': 'no-store' } })
    if (
      url.hostname !== 'studio.dylansteck.com' ||
      !token ||
      !env.ACCESS_AUD ||
      !env.OWNER_EMAIL ||
      !/^https:\/\/[\w-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER)
    )
      return deny()
    try {
      keys ??= createRemoteJWKSet(new URL('/cdn-cgi/access/certs', env.ACCESS_ISSUER))
      const { payload } = await jwtVerify(token, keys, {
        issuer: env.ACCESS_ISSUER,
        audience: env.ACCESS_AUD,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'email'],
      })
      if (payload.email !== env.OWNER_EMAIL) return deny()
    } catch {
      return deny()
    }
    try {
      const response = /^\/(api|media)\//.test(url.pathname)
        ? await api(request, env)
        : await env.ASSETS.fetch(request)
      const out = new Response(response.body, response)
      out.headers.set('Cache-Control', 'private, no-store')
      out.headers.set('X-Frame-Options', 'SAMEORIGIN')
      out.headers.set(
        'Content-Security-Policy',
        "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
      )
      out.headers.set('Referrer-Policy', 'no-referrer')
      out.headers.set('X-Robots-Tag', 'noindex')
      return out
    } catch {
      return Response.json({ error: 'Check the saved version before retrying.' }, { status: 500 })
    }
  },
}
