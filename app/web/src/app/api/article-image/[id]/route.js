/**
 * POST /api/article-image/[id]
 *
 * Server-side Next.js route that proxies to the API server's generate-image endpoint.
 * The API server generates the image (Gemini 3.1 Flash Image Preview), saves it to disk,
 * stores the URL in the article record, and returns the hero_image_url.
 *
 * This route is called client-side from ArticleVisual when no image is present,
 * allowing lazy on-demand generation for articles ingested before this feature.
 */

import { NextResponse } from 'next/server'
import { fetchApi } from '@/lib/server-api'

export async function POST(_request, { params }) {
  const { id } = await params
  if (!id) {
    return NextResponse.json({ hero_image_url: null }, { status: 400 })
  }

  try {
    const data = await fetchApi(`/articles/${id}/generate-image`, { method: 'POST' })
    return NextResponse.json({ hero_image_url: data?.hero_image_url ?? null })
  } catch {
    // Silently return null — the frontend will keep showing its placeholder
    return NextResponse.json({ hero_image_url: null })
  }
}
