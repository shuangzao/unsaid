import { NextResponse } from 'next/server'
import { NeonBoardRepository, neonConfigured } from '../../../../../src/infrastructure/neon-post-repository'
import { renderInstagramCard } from '../../../../../src/infrastructure/instagram-card'

export const runtime = 'nodejs'

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!neonConfigured()) return NextResponse.json({ ok: false }, { status: 404 })
  const post = await new NeonBoardRepository().getApprovedCard(id)
  if (!post) return NextResponse.json({ ok: false }, { status: 404 })
  const jpeg = await renderInstagramCard(post)
  return new NextResponse(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' },
  })
}
