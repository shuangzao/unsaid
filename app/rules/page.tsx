import type { Metadata } from 'next'
import UnsaidBoard from '../../src/presentation/components/UnsaidBoard'

export const metadata: Metadata = { title: 'Aturan Papan — Unsaid', description: 'Aturan agar papan pengakuan tetap aman.' }

export default function Page() {
  return <UnsaidBoard view="rules" />
}
