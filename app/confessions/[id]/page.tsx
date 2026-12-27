import type { Metadata } from 'next'
import UnsaidBoard from '../../../src/presentation/components/UnsaidBoard'

export const metadata: Metadata = {
  title: 'Detail Pengakuan — Unsaid',
  description: 'Satu pengakuan anonim di papan Unsaid.',
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <UnsaidBoard view="detail" postId={id} />
}
