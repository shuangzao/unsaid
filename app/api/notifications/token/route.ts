import { NextResponse } from 'next/server'
import { z } from 'zod'
import { NeonPostRepository, neonConfigured } from '../../../../src/infrastructure/neon-post-repository'

const schema = z.object({ token: z.string().min(20).max(4096), deviceId: z.string().min(4).max(128) })

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 })
  if (!neonConfigured()) return NextResponse.json({ ok: false, configured: false })
  await new NeonPostRepository().saveNotificationToken(parsed.data.token, parsed.data.deviceId)
  return NextResponse.json({ ok: true, configured: true })
}
