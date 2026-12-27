import type { Metadata } from 'next'
import UnsaidBoard from '../../src/presentation/components/UnsaidBoard'

export const metadata: Metadata = { title: 'Jelajah — Unsaid', description: 'Jelajah pengakuan satu-satu tanpa scroll tanpa ujung.' }

export default function Page() {
  return <UnsaidBoard view="explore" />
}
