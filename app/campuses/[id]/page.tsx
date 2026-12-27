import type { Metadata } from 'next'
import UnsaidBoard from '../../../src/presentation/components/UnsaidBoard'
import data from '../../../src/data/campuses.json'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const campus = data.campuses.find((c) => c.id === id)
  return {
    title: campus ? `${campus.name} — Unsaid` : 'Papan Kampus — Unsaid',
    description: campus ? `Pengakuan anonim dari ${campus.name}.` : 'Pengakuan anonim per kampus.',
  }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <UnsaidBoard view="campus-detail" campusId={id} />
}
