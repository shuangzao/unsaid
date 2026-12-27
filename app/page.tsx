import type { Metadata } from 'next'
import UnsaidBoard from '../src/presentation/components/UnsaidBoard'

export const metadata: Metadata = { title: 'Unsaid — tulis yang tak terucap', description: 'Papan pengakuan anonim. Tulis yang tak terucap, beri reaksi, komentar, bagikan sebagai gambar.' }

export default function Page() {
  return <UnsaidBoard view="board" />
}
