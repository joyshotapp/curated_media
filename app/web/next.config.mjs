import path from 'path'
import { fileURLToPath } from 'url'

const apiOrigin = process.env.API_ORIGIN || 'http://127.0.0.1:8787'
const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.NODE_ENV === 'production' ? 'standalone' : undefined,
  // Expose server-side-only env vars to the Next.js runtime (never sent to browser)
  env: {
    ADMIN_API_KEY: process.env.ADMIN_API_KEY,
  },
  turbopack: {
    root: __dirname,
  },
  async rewrites() {
    return [
      // /api/:path* is handled by app/api/[...path]/route.js (server-side proxy with admin key)
      {
        source: '/health',
        destination: `${apiOrigin}/health`,
      },
    ]
  },
}

export default nextConfig
