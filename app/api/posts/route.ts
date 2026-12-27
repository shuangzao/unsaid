import { NextResponse } from 'next/server'
import { z } from 'zod'
import { submitConfession } from '../../../src/application/submit-confession'
import { BynaraModerationClient } from '../../../src/infrastructure/bynara-moderation-client'
import { NeonPostRepository, NeonSearchRepository, neonConfigured } from '../../../src/infrastructure/neon-post-repository'
import { CATEGORIES, isValidInstagramUsername } from '../../../src/domain/confession'

export async function GET(req: Request) {
  if (!neonConfigured()) return NextResponse.json({ configured: false, posts: [], nextCursor: null })
  const u = new URL(req.url).searchParams
  try {
    const result = await new NeonSearchRepository().searchBoard({
      q: u.get('q') || '', category: u.get('category') || '', campus: u.get('campus') || '',
      range: u.get('range') || '', sort: u.get('sort') || 'terbaru',
      cursor: u.get('cursor') || '', limit: Number(u.get('limit') || 30),
    })
    return NextResponse.json({ configured: true, ...result })
  } catch {
    return NextResponse.json({ configured: true, posts: [], nextCursor: null, error: 'database_unavailable' }, { status: 503 })
  }
}

const inputSchema = z.object({
  text: z.string().min(10).max(500),
  category: z.enum(CATEGORIES),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  alias: z.string().max(24).default(''),
  campus: z.string().max(160).optional(),
  deviceId: z.string().min(8).max(80).regex(/^[A-Za-z0-9_-]+$/).optional(),
  instagramMentions: z.array(z.string().max(30).refine(isValidInstagramUsername)).max(5).optional(),
})

export async function POST(req: Request) {
  const parsed = inputSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ kind: 'rejected', reason: 'Isian tidak valid.' }, { status: 400 })
  if (!neonConfigured()) {
    // Neon belum terhubung: moderasi tetap jalan, klien menyimpan lokal.
    const verdict = await new BynaraModerationClient().moderate({
      text: parsed.data.text, category: parsed.data.category, alias: parsed.data.alias,
      campus: parsed.data.campus, instagramMentions: parsed.data.instagramMentions,
    })
    return NextResponse.json({ kind: 'unconfigured', verdict })
  }
  const outcome = await submitConfession(parsed.data, {
    moderation: new BynaraModerationClient(),
    repository: new NeonPostRepository(),
  })
  return NextResponse.json(outcome)
}
