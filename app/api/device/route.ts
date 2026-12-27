import { NextResponse } from 'next/server'
import { z } from 'zod'
import { NeonBoardRepository, neonConfigured } from '../../../src/infrastructure/neon-post-repository'
const schema = z.object({ deviceId: z.string().min(8).max(80).regex(/^[A-Za-z0-9_-]+$/) })
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 })
  if (neonConfigured()) await new NeonBoardRepository().ensureDevice(parsed.data.deviceId)
  return NextResponse.json({ ok: true, configured: neonConfigured() })
}
