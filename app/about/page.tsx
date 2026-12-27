import type { Metadata } from 'next'
import UnsaidBoard from '../../src/presentation/components/UnsaidBoard'

export const metadata: Metadata = { title: 'Tentang Unsaid', description: 'Papan pengakuan anonim untuk kampus dan umum.' }

export default function Page() {
  return <UnsaidBoard view="about" />
}
