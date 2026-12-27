import type { Metadata } from 'next'
import UnsaidBoard from '../../src/presentation/components/UnsaidBoard'

export const metadata: Metadata = { title: 'Tulis Pengakuan — Unsaid', description: 'Tempel pengakuan anonimmu di papan Unsaid.' }

export default function Page() {
  return <UnsaidBoard view="write" />
}
