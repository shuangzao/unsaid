import type { Metadata } from 'next'
import UnsaidBoard from '../../../src/presentation/components/UnsaidBoard'
import data from '../../../src/data/campuses.json'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const campus = data.campuses.find((c) => c.id === id)
  const title = campus ? `Menfess ${campus.name} — Unsaid` : 'Papan Kampus — Unsaid'
  const description = campus ? `Pengakuan dan curhatan anonim dari ${campus.name}. Tulis yang tak terucap, tanpa nama.` : 'Pengakuan anonim per kampus.'
  return {
    title,
    description,
    alternates: { canonical: `/campuses/${id}` },
    openGraph: { title, description, type: 'website', locale: 'id_ID', siteName: 'Unsaid', url: `https://unsaid.invitnesia.com/campuses/${id}` },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <UnsaidBoard view="campus-detail" campusId={id} />
}
