import { NextResponse } from 'next/server'
import { z } from 'zod'
import { NeonBoardRepository, neonConfigured } from '../../../../../src/infrastructure/neon-post-repository'
const schema = z.object({ deviceId: z.string().min(8).max(80), reaction: z.enum(['hati', 'peluk', 'tertawa']) })
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success || !neonConfigured()) return NextResponse.json({ ok: false }, { status: 400 })
  const result = await new NeonBoardRepository().toggleReaction(id, parsed.data.reaction, parsed.data.deviceId)
  return NextResponse.json({ ok: true, ...result })
}
