import { NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'
import { neonConfigured, ensureSchema } from '../../../src/infrastructure/neon-post-repository'
import { lookupInstagramHashtag, lookupInstagramBusiness } from '../../../src/infrastructure/instagram-discovery'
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
    const suggestions = rows.map((r) => ({ value: r.tag, label: `#${r.tag}`, detail: `${r.n} pengakuan` }))
    // Meta Hashtag Search is exact-name only (no prefix autocomplete) and
    // quota-limited; gated off until App Review approval. See
    // src/infrastructure/instagram-discovery.ts.
    if (q.length >= 2 && !suggestions.some((s) => s.value === q.toLowerCase())) {
      const meta = await lookupInstagramHashtag(q)
      if (meta) suggestions.unshift({ value: meta.name, label: `#${meta.name}`, detail: 'Instagram' })
    }
    return NextResponse.json({ suggestions })
  }
  if (type === 'instagram') {
    const rows = (await sql`select username, count(*)::int as n from unsaid_instagram_mentions
      where username ilike ${q + '%'} group by username order by n desc limit 8`) as any[]
    const suggestions = rows.map((r) => ({ value: r.username, label: `@${r.username}`, detail: 'Instagram' }))
    // Mentions & Tags API only covers mentions of our own account; exact
    // Business/Creator username validation is Business Discovery, gated off
    // until its permissions are granted. See instagram-discovery.ts.
    if (q.length >= 2 && !suggestions.some((s) => s.value === q.toLowerCase())) {
      const meta = await lookupInstagramBusiness(q)
      if (meta) suggestions.unshift({ value: meta.username, label: `@${meta.username}`, detail: meta.name || 'Instagram' })
    }
    return NextResponse.json({ suggestions })
  }
  const rows = (await sql`select distinct alias from unsaid_posts
    where alias ilike ${q + '%'} and alias <> 'Anonim' limit 8`) as any[]
  return NextResponse.json({ suggestions: rows.map((r) => ({ value: r.alias.replace(/\s+/g, '_'), label: `@${r.alias.replace(/\s+/g, '_')}`, detail: 'nama samaran' })) })
}
