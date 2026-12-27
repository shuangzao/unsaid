import type { Metadata, Viewport } from 'next'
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
  metadataBase: new URL('https://unsaid.invitnesia.com'),
  alternates: { canonical: '/' },
  keywords: ['menfess','pengakuan anonim','curhat anonim','menfess kampus','unsaid'],
  robots: { index: true, follow: true },
  title: 'Unsaid — tulis yang tak terucap',
  description: 'Unsaid — tulis yang tak terucap. Pengakuan dan curhatan anonim, tempel di papan, dapatkan reaksi dan komentar tanpa nama, bagikan sebagai gambar ke WA dan sosial.',
  openGraph: {
    title: 'Unsaid — tulis yang tak terucap',
    description: 'Pengakuan anonim di papan sticky notes. Tempel, beri reaksi, bagikan sebagai gambar.',
    type: 'website', locale: 'id_ID', siteName: 'Unsaid', url: 'https://unsaid.invitnesia.com',
  },
  twitter: { card: 'summary_large_image', title: 'Unsaid — tulis yang tak terucap', description: 'Pengakuan anonim, tempel di papan, bagikan sebagai gambar.' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body><Providers>{children}</Providers></body>
    </html>
  )
}
