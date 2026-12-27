import { NextResponse } from 'next/server'
import { BynaraModerationClient } from '../../../src/infrastructure/bynara-moderation-client'

export async function POST(req: Request) {
  let text = ''
  let category = ''
  try {
    const body = await req.json()
    text = String(body.text || '').slice(0, 500)
    category = String(body.category || '').slice(0, 40)
  } catch {
    return NextResponse.json({ decision: 'tahan', reason: 'Permintaan tidak valid.' })
  }
  if (!text.trim()) return NextResponse.json({ decision: 'tolak', reason: 'Teks kosong.' })
  return NextResponse.json(await new BynaraModerationClient().moderate(text, category))
}
