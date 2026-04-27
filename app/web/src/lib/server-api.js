const API_ORIGIN = process.env.API_ORIGIN || 'http://127.0.0.1:8787'
const API_BASE_URL = process.env.API_BASE_URL || `${API_ORIGIN}/api`
const IS_LOCAL_API = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(API_ORIGIN)
const SHOULD_BYPASS_CACHE = process.env.NODE_ENV !== 'production' || IS_LOCAL_API

function buildUrl(path, searchParams) {
  const url = new URL(path.replace(/^\//, ''), `${API_BASE_URL.replace(/\/$/, '')}/`)
  if (searchParams) {
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      url.searchParams.set(key, String(value))
    })
  }
  return url
}

export async function fetchApi(path, options = {}) {
  const { searchParams, next, cache, ...init } = options
  const resolvedCache = cache ?? (SHOULD_BYPASS_CACHE ? 'no-store' : undefined)
  const resolvedNext = resolvedCache ? undefined : (next ?? { revalidate: 300 })
  // Include admin key when available (set on the server, never exposed to the browser)
  const adminKey = typeof process !== 'undefined' ? process.env.ADMIN_API_KEY : undefined
  const response = await fetch(buildUrl(path, searchParams), {
    ...init,
    ...(resolvedCache ? { cache: resolvedCache } : {}),
    ...(resolvedNext ? { next: resolvedNext } : {}),
    headers: {
      'Content-Type': 'application/json',
      ...(adminKey ? { 'x-admin-key': adminKey } : {}),
      ...(init.headers || {}),
    },
  })

  if (!response.ok) {
    const error = new Error(`API request failed: ${response.status} ${response.statusText}`)
    error.status = response.status
    throw error
  }

  return response.json()
}

export function normalizeArticleList(data) {
  return data?.items || data?.articles || data || []
}

export function normalizeNewsletterList(data) {
  return data?.items || data?.newsletters || data || []
}

export async function getArticles(params = {}, next) {
  return normalizeArticleList(await fetchApi('/articles', { searchParams: params, next }))
}

export async function getArticle(id, next) {
  try {
    const data = await fetchApi(`/articles/${id}`, { next })
    return data?.article || (Array.isArray(data) ? null : data)
  } catch (error) {
    if (error?.status === 404) return null
    throw error
  }
}

export async function getNewsletters(params = {}, next) {
  return normalizeNewsletterList(await fetchApi('/newsletters', { searchParams: params, next }))
}

export async function getAdminSettings(next) {
  return fetchApi('/admin/settings', { next })
}
