import { NextResponse } from 'next/server'
import { NeonBoardRepository, neonConfigured } from '../../../../src/infrastructure/neon-post-repository'
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const deviceId = new URL(req.url).searchParams.get('deviceId') || ''
  if (!neonConfigured() || deviceId.length < 8) return NextResponse.json({ ok: false }, { status: 400 })
  const ok = await new NeonBoardRepository().deleteComment(id, deviceId)
  return NextResponse.json({ ok }, { status: ok ? 200 : 403 })
}
