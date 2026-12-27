import { NextResponse } from 'next/server'
import { z } from 'zod'
import { NeonBoardRepository, NeonSearchRepository, neonConfigured } from '../../../../src/infrastructure/neon-post-repository'
import { BynaraModerationClient } from '../../../../src/infrastructure/bynara-moderation-client'
const patchSchema = z.object({ deviceId: z.string().min(8).max(80), text: z.string().trim().min(10).max(500) })
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const parsed = patchSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success || !neonConfigured()) return NextResponse.json({ ok: false }, { status: 400 })
  const repo = new NeonBoardRepository()
  const existing = await repo.getMine(id, parsed.data.deviceId)
  const verdict = await new BynaraModerationClient().moderate({
    text: parsed.data.text,
    category: existing?.category || 'Rahasia',
    alias: existing?.alias,
    campus: existing?.campus,
    instagramMentions: existing?.instagramMentions,
  })
  const ok = await repo.updateMine(id, parsed.data.deviceId, parsed.data.text, verdict.decision, verdict.reason)
  return NextResponse.json({ ok, status: verdict.decision, reason: verdict.reason }, { status: ok ? 200 : 403 })
}
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const deviceId = new URL(req.url).searchParams.get('deviceId') || ''
  if (!neonConfigured() || deviceId.length < 8) return NextResponse.json({ ok: false }, { status: 400 })
  const ok = await new NeonBoardRepository().deleteMine(id, deviceId)
  return NextResponse.json({ ok }, { status: ok ? 200 : 403 })
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!neonConfigured()) return NextResponse.json({ post: null }, { status: 404 })
  const post = await new NeonSearchRepository().getApproved(id)
  return NextResponse.json({ post }, { status: post ? 200 : 404 })
}
