import { NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'
import { neonConfigured, ensureSchema } from '../../../src/infrastructure/neon-post-repository'
import { lookupInstagramHashtag, lookupInstagramBusiness } from '../../../src/infrastructure/instagram-discovery'
import { curatedHashtagSuggestions, datamuseHashtagSuggestions, ritekitHashtagSuggestions } from '../../../src/infrastructure/hashtag-suggestions'
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams
  const q = (u.get('q') || '').slice(0, 40)
  const type = u.get('type') || 'mention'
  if (type === 'hashtag') {
    // Lawful third-party routes only; no Instagram scraping. Order:
    // Unsaid's own tags, curated lexicon, Datamuse (free), RiteKit
    // (only with RITEKIT_CLIENT_ID), then Meta exact-name validation
    // (gated until App Review). See hashtag-suggestions.ts.
    let suggestions: { value: string; label: string; detail: string }[] = []
    if (neonConfigured()) {
      await ensureSchema()
      const sql = neon(process.env.DATABASE_URL as string)
      const rows = (await sql`select tag, count(*)::int as n from unsaid_hashtags
        where tag ilike ${q + '%'} group by tag order by n desc limit 8`) as any[]
      suggestions = rows.map((r) => ({ value: r.tag, label: `#${r.tag}`, detail: `${r.n} pengakuan` }))
    }
    const seen = new Set(suggestions.map((s) => s.value.toLowerCase()))
    const add = (items: typeof suggestions) => {
      for (const item of items) {
        const key = item.value.toLowerCase()
        if (!seen.has(key) && suggestions.length < 8) { seen.add(key); suggestions.push(item) }
      }
    }
    add(curatedHashtagSuggestions(q))
    if (suggestions.length < 8) add(await datamuseHashtagSuggestions(q))
    if (suggestions.length < 5) add(await ritekitHashtagSuggestions(q))
    if (q.length >= 2 && !seen.has(q.toLowerCase())) {
      const meta = await lookupInstagramHashtag(q)
      if (meta) suggestions.unshift({ value: meta.name, label: `#${meta.name}`, detail: 'Instagram' })
    }
    return NextResponse.json({ suggestions: suggestions.slice(0, 8) })
  }
  if (!neonConfigured()) return NextResponse.json({ suggestions: [] })
  await ensureSchema()
  const sql = neon(process.env.DATABASE_URL as string)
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
