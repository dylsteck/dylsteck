// Used only by the loopback development server. Production always enters worker.ts.
import { api, type Bindings } from './api'
export default {
  fetch(
    request: Request,
    env: Bindings & { ASSETS: { fetch: (r: Request) => Promise<Response> } },
  ) {
    const url = new URL(request.url)
    if (!['localhost', '127.0.0.1'].includes(url.hostname))
      return new Response(null, { status: 403 })
    return /^\/(api|media)\//.test(url.pathname) ? api(request, env) : env.ASSETS.fetch(request)
  },
}
