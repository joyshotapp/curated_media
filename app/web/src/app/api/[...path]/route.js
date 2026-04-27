/**
 * Catch-all API proxy route.
 * Forwards all /api/* requests to the backend, injecting X-Admin-Key
 * from ADMIN_API_KEY (available at runtime in the Docker container via env_file).
 *
 * Route priority in Next.js App Router:
 *   api/admin/auth/route.js     → takes precedence for /api/admin/auth
 *   api/article-image/[id]/     → takes precedence for /api/article-image/:id
 *   api/[...path]/route.js      → handles everything else
 */

const API_ORIGIN = process.env.API_ORIGIN || 'http://127.0.0.1:8787'

async function proxyRequest(request, { params }) {
  const { path } = await params
  const url = new URL(request.url)
  const targetUrl = `${API_ORIGIN}/api/${path.join('/')}${url.search}`

  const adminKey = process.env.ADMIN_API_KEY

  // Forward original headers, inject admin key, strip Next.js-internal headers
  const forwardHeaders = new Headers()
  for (const [key, value] of request.headers.entries()) {
    if (key.startsWith('x-nextjs') || key === 'host') continue
    forwardHeaders.set(key, value)
  }
  if (adminKey) {
    forwardHeaders.set('x-admin-key', adminKey)
  }

  const hasBody = !['GET', 'HEAD'].includes(request.method)
  const body = hasBody ? await request.arrayBuffer() : undefined

  const response = await fetch(targetUrl, {
    method: request.method,
    headers: forwardHeaders,
    body: body ? body : undefined,
    // Don't follow redirects blindly
    redirect: 'manual',
  })

  const responseHeaders = new Headers()
  for (const [key, value] of response.headers.entries()) {
    // Don't forward transfer-encoding or connection headers
    if (['transfer-encoding', 'connection', 'keep-alive'].includes(key)) continue
    responseHeaders.set(key, value)
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  })
}

export const GET     = proxyRequest
export const POST    = proxyRequest
export const PATCH   = proxyRequest
export const PUT     = proxyRequest
export const DELETE  = proxyRequest
