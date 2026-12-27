import { NextResponse } from 'next/server'
import { z } from 'zod'
import { claimDevice } from '../../../../src/infrastructure/device-account-server'
import { neonConfigured } from '../../../../src/infrastructure/neon-post-repository'
const schema = z.object({
  code: z.string().min(8).max(40), fingerprint: z.string().min(8).max(80),
  signals: z.object({
    screenW: z.number(), screenH: z.number(), pixelRatio: z.number(), colorDepth: z.number(),
    timezone: z.string().max(60), language: z.string().max(20), platform: z.string().max(60),
    cores: z.number(), memory: z.number(), touchPoints: z.number(),
  }),
})
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success || !neonConfigured()) return NextResponse.json({ ok: false }, { status: 400 })
  const deviceId = await claimDevice(parsed.data.code, parsed.data.fingerprint, parsed.data.signals)
  return NextResponse.json({ ok: !!deviceId, deviceId }, { status: deviceId ? 200 : 404 })
}
