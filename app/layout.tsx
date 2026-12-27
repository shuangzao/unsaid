import type { Metadata } from 'next'
import './globals.css'
import Providers from '../src/presentation/providers'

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
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body><Providers>{children}</Providers></body>
    </html>
  )
}
