import { NextResponse } from 'next/server'
import { NeonBoardRepository, neonConfigured } from '../../../../src/infrastructure/neon-post-repository'
export async function GET(req: Request) {
  const deviceId = new URL(req.url).searchParams.get('deviceId') || ''
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(deviceId)) return NextResponse.json({ posts: [] }, { status: 400 })
  if (!neonConfigured()) return NextResponse.json({ configured: false, posts: [] })
  return NextResponse.json({ configured: true, posts: await new NeonBoardRepository().listMine(deviceId) })
}
