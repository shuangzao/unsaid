import type { Metadata } from 'next'
import UnsaidBoard from '../../src/presentation/components/UnsaidBoard'

export const metadata: Metadata = { title: 'Pengakuan Saya — Unsaid', description: 'Kelola pengakuanmu, balas komentar, posting ke Instagram.' }

export default function Page() {
  return <UnsaidBoard view="me" />
}
