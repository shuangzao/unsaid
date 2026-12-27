import type { Metadata } from 'next'
import UnsaidBoard from '../../src/presentation/components/UnsaidBoard'

export const metadata: Metadata = { title: 'Papan Kampus — Unsaid', description: 'Pengakuan anonim per kampus di Indonesia.' }

export default function Page() {
  return <UnsaidBoard view="campuses" />
}
