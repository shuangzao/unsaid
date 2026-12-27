import type { NextConfig } from 'next'
const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/api/posts/[id]/card': ['./src/assets/fonts/*.ttf'],
  },
}
export default nextConfig
