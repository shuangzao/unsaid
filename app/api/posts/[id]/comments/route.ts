import { NextResponse } from 'next/server'
import { z } from 'zod'
import { NeonBoardRepository, neonConfigured } from '../../../../../src/infrastructure/neon-post-repository'
import { BynaraModerationClient } from '../../../../../src/infrastructure/bynara-moderation-client'
const schema = z.object({
  deviceId: z.string().min(8).max(80), alias: z.string().max(24).default(''),
  text: z.string().trim().min(2).max(240), parentId: z.string().uuid().optional(),
})
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success || !neonConfigured()) return NextResponse.json({ ok: false }, { status: 400 })
  const verdict = await new BynaraModerationClient().moderate({ text: parsed.data.text, category: 'Komentar', alias: parsed.data.alias })
  if (verdict.decision !== 'lolos') return NextResponse.json({ ok: false, reason: verdict.reason }, { status: 422 })
  const comment = await new NeonBoardRepository().addComment(
    id, parsed.data.deviceId, parsed.data.alias.trim() || 'Anonim', parsed.data.text, parsed.data.parentId)
  return NextResponse.json({ ok: true, comment })
}
