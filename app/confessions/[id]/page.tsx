import type { Metadata } from 'next'
import UnsaidBoard from '../../../src/presentation/components/UnsaidBoard'
import { NeonBoardRepository, neonConfigured } from '../../../src/infrastructure/neon-post-repository'

const SITE = 'https://unsaid.invitnesia.com'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const fallback: Metadata = {
    title: 'Detail Pengakuan — Unsaid',
    description: 'Satu pengakuan anonim di papan Unsaid.',
    alternates: { canonical: `/confessions/${id}` },
  }
  if (!neonConfigured()) return fallback
  try {
    const post = await new NeonBoardRepository().getApprovedCard(id)
    if (!post) return fallback
    const excerpt = post.text.length > 90 ? `${post.text.slice(0, 87).trim()}…` : post.text
    const description = post.text.length > 160 ? `${post.text.slice(0, 157).trim()}…` : post.text
    const image = `${SITE}/api/posts/${id}/card.jpg`
    return {
      title: `“${excerpt}” — Unsaid`,
      description,
      alternates: { canonical: `/confessions/${id}` },
      openGraph: {
        title: `Pengakuan anonim${post.campus ? ` · ${post.campus}` : ''} — Unsaid`,
        description,
        type: 'article',
        locale: 'id_ID',
        siteName: 'Unsaid',
        url: `${SITE}/confessions/${id}`,
        images: [{ url: image, width: 1080, height: 1350, alt: 'Kartu pengakuan Unsaid' }],
      },
      twitter: { card: 'summary_large_image', title: 'Pengakuan anonim — Unsaid', description, images: [image] },
    }
  } catch {
    return fallback
  }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <UnsaidBoard view="detail" postId={id} />
}
