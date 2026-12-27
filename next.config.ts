import type { NextConfig } from 'next'
const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/api/posts/[id]/card': ['./src/assets/fonts/*.ttf'],
  },
  async headers() {
    return [
      {
        source: '/((?!_next/static|api/).*)',
        headers: [{ key: 'Cache-Control', value: 'no-cache, must-revalidate' }],
      },
    ]
  },
}
export default nextConfig
