import { NextResponse } from 'next/server'
import { BynaraModerationClient } from '../../../src/infrastructure/bynara-moderation-client'

export async function POST(req: Request) {
  let fields: {
    text: string; category: string; alias?: string; campus?: string
    instagramMentions?: string[]; hashtags?: string[]; mentions?: string[]
  }
  try {
    const body = await req.json()
    const strList = (v: unknown) => Array.isArray(v)
      ? v.map((x) => String(x).slice(0, 40)).slice(0, 10) : undefined
    fields = {
      text: String(body.text || '').slice(0, 500),
      category: String(body.category || '').slice(0, 40),
      alias: body.alias ? String(body.alias).slice(0, 40) : undefined,
      campus: body.campus ? String(body.campus).slice(0, 160) : undefined,
      instagramMentions: strList(body.instagramMentions),
      hashtags: strList(body.hashtags),
      mentions: strList(body.mentions),
    }
  } catch {
    return NextResponse.json({ decision: 'tahan', reason: 'Permintaan tidak valid.' })
  }
  if (!fields.text.trim()) return NextResponse.json({ decision: 'tolak', reason: 'Teks kosong.' })
  return NextResponse.json(await new BynaraModerationClient().moderate(fields))
}
