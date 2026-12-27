import { NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'
import { neonConfigured, ensureSchema } from '../../../src/infrastructure/neon-post-repository'
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams
  const q = (u.get('q') || '').slice(0, 40)
  const type = u.get('type') || 'mention'
  if (!neonConfigured()) return NextResponse.json({ suggestions: [] })
  await ensureSchema()
  const sql = neon(process.env.DATABASE_URL as string)
  if (type === 'hashtag') {
    const rows = (await sql`select tag, count(*)::int as n from unsaid_hashtags
      where tag ilike ${q + '%'} group by tag order by n desc limit 8`) as any[]
    return NextResponse.json({ suggestions: rows.map((r) => ({ value: r.tag, label: `#${r.tag}`, detail: `${r.n} pengakuan` })) })
  }
  const rows = (await sql`select distinct alias from unsaid_posts
    where alias ilike ${q + '%'} and alias <> 'Anonim' limit 8`) as any[]
  return NextResponse.json({ suggestions: rows.map((r) => ({ value: r.alias.replace(/\s+/g, '_'), label: `@${r.alias.replace(/\s+/g, '_')}`, detail: 'nama samaran' })) })
}
