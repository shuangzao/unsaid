import type { Metadata, Viewport } from 'next'
import { Fraunces, Plus_Jakarta_Sans, Caveat } from 'next/font/google'
const fraunces = Fraunces({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-display', display: 'swap' })
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-body', display: 'swap' })
const caveat = Caveat({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-hand', display: 'swap' })
import './globals.css'
import Providers from '../src/presentation/providers'

// Zoom dikunci seperti aplikasi native Threads/Instagram.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#101010',
}

export const metadata: Metadata = {
  metadataBase: new URL('https://unsaid-shuangzao.vercel.app'),
  title: 'Unsaid — tulis yang tak terucap',
  description: 'Unsaid — tulis yang tak terucap. Pengakuan dan curhatan anonim, tempel di papan, dapatkan reaksi dan komentar tanpa nama, bagikan sebagai gambar ke WA dan sosial.',
  openGraph: {
    title: 'Unsaid — tulis yang tak terucap',
    description: 'Pengakuan anonim di papan sticky notes. Tempel, beri reaksi, bagikan sebagai gambar.',
    type: 'website', locale: 'id_ID', siteName: 'Unsaid',
  },
  twitter: { card: 'summary_large_image', title: 'Unsaid — tulis yang tak terucap', description: 'Pengakuan anonim, tempel di papan, bagikan sebagai gambar.' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${fraunces.variable} ${jakarta.variable} ${caveat.variable}`}>
      <body><Providers>{children}</Providers></body>
    </html>
  )
}
