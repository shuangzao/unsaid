// Infrastructure (server-only): repository Neon Postgres.
// Connection string hanya dari env DATABASE_URL, publik tidak pegang kredensial.
import { neon } from '@neondatabase/serverless'
import { extractHashtags, extractMentions, type Confession, type NewConfessionInput } from '@/src/domain/confession'
import type { ConfessionRepository } from '@/src/application/ports'

export function neonConfigured(): boolean {
  return !!process.env.DATABASE_URL
}

function sql() {
  return neon(process.env.DATABASE_URL as string)
}

interface PostRow {
  id: string; text: string; category: Confession['category']; color: string
  alias: string; kampus_nama: string | null; reports: number; created_at: string
  hati: number; api: number; tertawa: number
  ai_score?: number | null; ai_label?: string | null
}

export class NeonPostRepository implements ConfessionRepository {
  async listApproved(): Promise<Confession[]> {
    await ensureSchema()
    const rows = (await sql()`
      select p.id, p.text, p.category, p.color, p.alias, p.kampus_nama, p.reports, p.created_at, p.ai_score, p.ai_label,
        count(r.*) filter (where r.reaction = 'hati')::int as hati,
        count(r.*) filter (where r.reaction in ('api', 'peluk'))::int as api,
        count(r.*) filter (where r.reaction = 'tertawa')::int as tertawa
      from unsaid_posts p
      left join unsaid_reactions r on r.post_id = p.id
      where p.status = 'lolos' and p.reports < 3
      group by p.id
      order by p.created_at desc
      limit 200`) as PostRow[]
    const comments = (await sql()`
      select c.id, c.post_id, c.alias, c.text, c.created_at, c.parent_id, c.owner_id, (select count(*)::int from unsaid_comment_reactions cr where cr.comment_id = c.id) as likes from unsaid_comments c
      where c.status = 'lolos' order by c.created_at asc`) as {
      id: string; post_id: string; alias: string; text: string; created_at: string
      parent_id: string | null; owner_id: string | null; likes: number
    }[]
    return rows.map((row) => ({
      id: row.id, text: row.text, category: row.category, color: row.color,
      alias: row.alias, campus: row.kampus_nama || undefined, at: new Date(row.created_at).getTime(), reports: row.reports,
      reactions: { hati: row.hati, api: row.api, tertawa: row.tertawa }, aiScore: row.ai_score ?? undefined, aiLabel: (row.ai_label as Confession['aiLabel']) || undefined,
      comments: comments.filter((c) => c.post_id === row.id)
        .map((c) => ({ id: c.id, alias: c.alias, text: c.text, at: new Date(c.created_at).getTime(), parentId: c.parent_id || undefined, ownerId: c.owner_id || undefined, likes: c.likes || 0 })),
    }))
  }

  async create(input: NewConfessionInput, status: 'lolos' | 'tahan', reason: string, ai?: { score?: number; label?: string }): Promise<Confession> {
    await ensureSchema()
    if (input.deviceId) await sql()`insert into unsaid_device_accounts (id) values (${input.deviceId}) on conflict (id) do update set last_seen_at = now()`
    const rows = (await sql()`
      insert into unsaid_posts (text, category, color, alias, kampus_nama, status, moderation_reason, owner_id, ai_score, ai_label)
      values (${input.text}, ${input.category}, ${input.color}, ${input.alias}, ${input.campus || null}, ${status}, ${reason}, ${input.deviceId || null}, ${ai?.score ?? null}, ${ai?.label ?? null})
      returning id, created_at`) as { id: string; created_at: string }[]
    for (const username of input.instagramMentions || []) {
      await sql()`insert into unsaid_instagram_mentions (post_id, username) values (${rows[0].id}, ${username.toLowerCase()}) on conflict do nothing`
    }
    for (const tag of extractHashtags(input.text)) {
      await sql()`insert into unsaid_hashtags (post_id, tag) values (${rows[0].id}, ${tag}) on conflict do nothing`
    }
    for (const alias of extractMentions(input.text)) {
      const owner = (await sql()`select owner_id from unsaid_posts where lower(alias) = lower(${alias}) and owner_id is not null order by created_at desc limit 1`) as any[]
      await sql()`insert into unsaid_mentions (post_id, mentioned_alias, device_id) values (${rows[0].id}, ${alias}, ${owner[0]?.owner_id || null})`
    }
    return {
      id: rows[0].id, text: input.text, category: input.category, color: input.color,
      alias: input.alias, campus: input.campus, at: new Date(rows[0].created_at).getTime(), reports: 0,
      reactions: { hati: 0, api: 0, tertawa: 0 }, comments: [], ownerId: input.deviceId, status, instagramMentions: input.instagramMentions || [],
    }
  }

  async saveNotificationToken(token: string, deviceId: string): Promise<void> {
    await sql()`
      insert into unsaid_notification_tokens (token, device_id)
      values (${token}, ${deviceId})
      on conflict (token) do update set device_id = excluded.device_id, last_seen_at = now()`
  }
}

// ---- Perluasan: device account, kepemilikan, komentar berulir, reaksi server ----
let schemaReady: Promise<void> | null = null
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const q = sql()
      await q`create table if not exists unsaid_device_accounts (id text primary key, created_at timestamptz not null default now(), last_seen_at timestamptz not null default now())`
      await q`alter table unsaid_posts add column if not exists owner_id text`
      await q`alter table unsaid_comments add column if not exists owner_id text`
      await q`alter table unsaid_comments add column if not exists parent_id uuid references unsaid_comments(id) on delete cascade`
      await q`alter table unsaid_comments add column if not exists read_at timestamptz`
      await q`create table if not exists unsaid_reports (post_id uuid not null references unsaid_posts(id) on delete cascade, device_id text not null, created_at timestamptz not null default now(), primary key (post_id, device_id))`
      await q`create table if not exists unsaid_mentions (post_id uuid references unsaid_posts(id) on delete cascade, comment_id uuid references unsaid_comments(id) on delete cascade, mentioned_alias text not null, device_id text, created_at timestamptz not null default now())`
      await q`create table if not exists unsaid_hashtags (post_id uuid not null references unsaid_posts(id) on delete cascade, tag text not null, primary key (post_id, tag))`
      await q`create index if not exists unsaid_hashtags_tag_idx on unsaid_hashtags (tag)`
      await q`alter table unsaid_posts add column if not exists ig_media_id text`
      await q`alter table unsaid_posts add column if not exists ai_score int`
      await q`alter table unsaid_posts add column if not exists ai_label text`
      await q`alter table unsaid_posts add column if not exists ig_posted_at timestamptz`
      await q`create table if not exists unsaid_instagram_mentions (post_id uuid not null references unsaid_posts(id) on delete cascade, username text not null, primary key (post_id, username))`
      // Satu voter hanya satu reaksi per pengakuan: bersihkan duplikat lama
      // (sisakan satu), lalu kunci dengan unique index.
      await q`delete from unsaid_reactions r using unsaid_reactions r2
        where r.post_id = r2.post_id and r.voter = r2.voter and r.reaction > r2.reaction`
      await q`create unique index if not exists unsaid_reactions_one_per_voter_idx on unsaid_reactions (post_id, voter)`
      await q`create table if not exists unsaid_comment_reactions (comment_id uuid not null references unsaid_comments(id) on delete cascade, voter text not null, created_at timestamptz not null default now(), primary key (comment_id, voter))`
    })()
  }
  return schemaReady
}

export class NeonBoardRepository extends NeonPostRepository {
  async ensureDevice(id: string) {
    await ensureSchema()
    await sql()`insert into unsaid_device_accounts (id) values (${id})
      on conflict (id) do update set last_seen_at = now()`
  }
  async listMine(ownerId: string): Promise<Confession[]> {
    await ensureSchema()
    const rows = (await sql()`
      select p.id, p.text, p.category, p.color, p.alias, p.kampus_nama, p.reports, p.created_at, p.ai_score, p.ai_label,
        p.status, p.moderation_reason, p.owner_id, p.ig_media_id,
        count(r.*) filter (where r.reaction = 'hati')::int as hati,
        count(r.*) filter (where r.reaction in ('api', 'peluk'))::int as api,
        count(r.*) filter (where r.reaction = 'tertawa')::int as tertawa
      from unsaid_posts p left join unsaid_reactions r on r.post_id = p.id
      where p.owner_id = ${ownerId} group by p.id order by p.created_at desc limit 200`) as any[]
    const comments = (await sql()`
      select c.id, c.post_id, c.alias, c.text, c.created_at, c.parent_id, c.owner_id, c.read_at, (select count(*)::int from unsaid_comment_reactions cr where cr.comment_id = c.id) as likes
      from unsaid_comments c join unsaid_posts p on p.id = c.post_id
      where p.owner_id = ${ownerId} and c.status = 'lolos' order by c.created_at asc`) as any[]
    return rows.map((row) => ({
      id: row.id, text: row.text, category: row.category, color: row.color, alias: row.alias,
      campus: row.kampus_nama || undefined, at: new Date(row.created_at).getTime(), reports: row.reports,
      ownerId: row.owner_id, igMediaId: row.ig_media_id || undefined, status: row.status, moderationReason: row.moderation_reason || undefined,
      reactions: { hati: row.hati, api: row.api, tertawa: row.tertawa }, aiScore: row.ai_score ?? undefined, aiLabel: (row.ai_label as Confession['aiLabel']) || undefined,
      comments: comments.filter((c) => c.post_id === row.id).map((c) => ({
        id: c.id, alias: c.alias, text: c.text, at: new Date(c.created_at).getTime(),
        parentId: c.parent_id || undefined, ownerId: c.owner_id || undefined,
        readAt: c.read_at ? new Date(c.read_at).getTime() : undefined, likes: c.likes || 0,
      })),
    }))
  }
  async updateMine(id: string, ownerId: string, text: string, status: 'lolos' | 'tahan' | 'tolak', reason: string) {
    await ensureSchema()
    const rows = (await sql()`update unsaid_posts set text = ${text}, status = ${status}, moderation_reason = ${reason}
      where id = ${id} and owner_id = ${ownerId} returning id`) as any[]
    return rows.length > 0
  }
  async getMine(id: string, ownerId: string) {
    await ensureSchema()
    const rows = (await sql()`select id, text, category, color, alias, kampus_nama, status, ig_media_id, created_at
      from unsaid_posts where id = ${id} and owner_id = ${ownerId}`) as any[]
    if (!rows.length) return null
    const r = rows[0]
    const mentions = (await sql()`select username from unsaid_instagram_mentions where post_id = ${id} order by username`) as any[]
    return { id: r.id, text: r.text, category: r.category, color: r.color, alias: r.alias,
      campus: r.kampus_nama || undefined, status: r.status, igMediaId: r.ig_media_id || undefined,
      instagramMentions: mentions.map((m) => m.username),
      at: new Date(r.created_at).getTime() }
  }
  async getApprovedCard(id: string) {
    await ensureSchema()
    const rows = (await sql()`select id, text, category, color, alias, kampus_nama, status, created_at
      from unsaid_posts where id = ${id} and status = 'lolos' and reports < 3`) as any[]
    if (!rows.length) return null
    const r = rows[0]
    const mentions = (await sql()`select username from unsaid_instagram_mentions where post_id = ${id} order by username`) as any[]
    return { id: r.id, text: r.text, category: r.category, color: r.color, alias: r.alias,
      campus: r.kampus_nama || undefined, status: r.status,
      instagramMentions: mentions.map((m) => m.username),
      at: new Date(r.created_at).getTime() }
  }
  async markInstagramPosted(id: string, mediaId: string) {
    await ensureSchema()
    await sql()`update unsaid_posts set ig_media_id = ${mediaId}, ig_posted_at = now() where id = ${id}`
  }
  /** Postingan IG sudah dihapus pemiliknya: lupakan media lama agar bisa posting lagi. */
  async clearInstagramPosted(id: string) {
    await ensureSchema()
    await sql()`update unsaid_posts set ig_media_id = null, ig_posted_at = null where id = ${id}`
  }
  async deleteMine(id: string, ownerId: string) {
    await ensureSchema()
    const rows = (await sql()`delete from unsaid_posts where id = ${id} and owner_id = ${ownerId} returning id`) as any[]
    return rows.length > 0
  }
  /** Satu voter satu reaksi: sama = batal, beda = ganti, belum ada = tambah. */
  async toggleReaction(postId: string, reaction: string, voter: string) {
    await ensureSchema()
    const existing = (await sql()`select reaction from unsaid_reactions where post_id = ${postId} and voter = ${voter}`) as any[]
    const previousRaw = existing[0]?.reaction as string | undefined
    const previous = previousRaw === 'peluk' ? 'api' : previousRaw
    let current: string | null = null
    if (previous === reaction) {
      await sql()`delete from unsaid_reactions where post_id = ${postId} and voter = ${voter}`
    } else if (previous) {
      await sql()`update unsaid_reactions set reaction = ${reaction} where post_id = ${postId} and voter = ${voter}`
      current = reaction
    } else {
      await sql()`insert into unsaid_reactions (post_id, reaction, voter) values (${postId}, ${reaction}, ${voter})`
      current = reaction
    }
    const counts = (await sql()`
      select count(*) filter (where reaction = 'hati')::int as hati,
             count(*) filter (where reaction in ('api', 'peluk'))::int as api,
             count(*) filter (where reaction = 'tertawa')::int as tertawa
      from unsaid_reactions where post_id = ${postId}`) as any[]
    return {
      active: current !== null,
      reaction: current,
      previous: previous || null,
      reactions: { hati: counts[0].hati, api: counts[0].api, tertawa: counts[0].tertawa },
    }
  }
  async addComment(postId: string, ownerId: string, alias: string, text: string, parentId?: string) {
    await ensureSchema()
    const rows = (await sql()`insert into unsaid_comments (post_id, alias, text, status, owner_id, parent_id)
      values (${postId}, ${alias}, ${text}, 'lolos', ${ownerId}, ${parentId || null})
      returning id, created_at`) as any[]
    for (const mentioned of extractMentions(text)) {
      const owner = (await sql()`select owner_id from unsaid_posts where lower(alias) = lower(${mentioned}) and owner_id is not null order by created_at desc limit 1`) as any[]
      await sql()`insert into unsaid_mentions (post_id, comment_id, mentioned_alias, device_id) values (${postId}, ${rows[0].id}, ${mentioned}, ${owner[0]?.owner_id || null})`
    }
    return { id: rows[0].id, alias, text, at: new Date(rows[0].created_at).getTime(), parentId, ownerId }
  }
  /** Hati komentar: satu voter satu hati, klik lagi membatalkan. */
  async toggleCommentLike(commentId: string, voter: string) {
    await ensureSchema()
    const existing = (await sql()`select comment_id from unsaid_comment_reactions where comment_id = ${commentId} and voter = ${voter}`) as any[]
    let liked = false
    if (existing.length) {
      await sql()`delete from unsaid_comment_reactions where comment_id = ${commentId} and voter = ${voter}`
    } else {
      await sql()`insert into unsaid_comment_reactions (comment_id, voter) values (${commentId}, ${voter}) on conflict do nothing`
      liked = true
    }
    const counts = (await sql()`select count(*)::int as likes from unsaid_comment_reactions where comment_id = ${commentId}`) as any[]
    return { liked, likes: counts[0].likes }
  }
  async deleteComment(id: string, ownerId: string) {
    await ensureSchema()
    const rows = (await sql()`delete from unsaid_comments where id = ${id} and owner_id = ${ownerId} returning id`) as any[]
    return rows.length > 0
  }
  async markRead(ownerId: string) {
    await ensureSchema()
    await sql()`update unsaid_comments c set read_at = now() from unsaid_posts p
      where p.id = c.post_id and p.owner_id = ${ownerId} and c.read_at is null and c.owner_id is distinct from ${ownerId}`
  }
  async report(postId: string, deviceId: string) {
    await ensureSchema()
    const rows = (await sql()`insert into unsaid_reports (post_id, device_id) values (${postId}, ${deviceId})
      on conflict do nothing returning post_id`) as any[]
    if (rows.length) await sql()`update unsaid_posts set reports = reports + 1 where id = ${postId}`
    return rows.length > 0
  }
}

export interface BoardQuery { q?: string; category?: string; campus?: string; range?: string; sort?: string; cursor?: string; limit?: number }
export class NeonSearchRepository extends NeonBoardRepository {
  async searchBoard(query: BoardQuery) {
    await ensureSchema()
    const q = sql() as any
    try {
      await q`create extension if not exists pg_trgm`
      await q`create index if not exists unsaid_posts_text_trgm_idx on unsaid_posts using gin (text gin_trgm_ops)`
      await q`create index if not exists unsaid_posts_category_idx on unsaid_posts (status, category, created_at desc)`
      await q`create index if not exists unsaid_posts_kampus_idx on unsaid_posts (status, kampus_nama, created_at desc)`
    } catch { /* indeks opsional, pencarian tetap jalan */ }
    const limit = Math.min(Math.max(query.limit || 30, 1), 60)
    const rows = (await q`
      select p.id, p.text, p.category, p.color, p.alias, p.kampus_nama, p.reports, p.created_at, p.owner_id, p.ai_score, p.ai_label,
        count(distinct r.voter) filter (where r.reaction = 'hati')::int as hati,
        count(distinct r.voter) filter (where r.reaction in ('api', 'peluk'))::int as api,
        count(distinct r.voter) filter (where r.reaction = 'tertawa')::int as tertawa,
        count(distinct c.id)::int as comment_count,
        (count(distinct r.voter) * 2 + count(distinct c.id) * 3) as hot_score,
        case when ${query.q || ''} = '' then 0 else similarity(p.text, ${query.q || ''}) end as relevance
      from unsaid_posts p
      left join unsaid_reactions r on r.post_id = p.id
      left join unsaid_comments c on c.post_id = p.id and c.status = 'lolos'
      where p.status = 'lolos' and p.reports < 3
        and (${query.category || ''} = '' or p.category = ${query.category || ''})
        and (${query.campus || ''} = '' or p.kampus_nama = ${query.campus || ''})
        and (${query.q || ''} = '' or (${query.q || ''} like '#%' and exists (select 1 from unsaid_hashtags h where h.post_id = p.id and h.tag = lower(substring(${query.q || ''} from 2)))) or p.text ilike ${'%' + (query.q || '') + '%'} or p.alias ilike ${'%' + (query.q || '') + '%'} or similarity(p.text, ${query.q || ''}) > 0.12)
        and (${query.range || ''} = '' or p.created_at > now() - case ${query.range || ''} when 'hari' then interval '1 day' when 'minggu' then interval '7 days' else interval '100 years' end)
        and (${query.cursor || ''} = '' or p.created_at < ${query.cursor || '2999-01-01'}::timestamptz)
      group by p.id
      order by
        case when ${query.q || ''} <> '' then similarity(p.text, ${query.q || ''}) else 0 end desc,
        case when ${query.sort || 'terbaru'} = 'terpanas' then (count(distinct r.voter) * 2 + count(distinct c.id) * 3) else 0 end desc,
        case when ${query.sort || 'terbaru'} = 'reaksi' then count(distinct r.voter) else 0 end desc,
        p.created_at desc
      limit ${limit + 1}`) as any[]
    const page = rows.slice(0, limit)
    const ids = page.map((r) => r.id)
    const comments = ids.length ? (await q`
      select c.id, c.post_id, c.alias, c.text, c.created_at, c.parent_id, c.owner_id, (select count(*)::int from unsaid_comment_reactions cr where cr.comment_id = c.id) as likes from unsaid_comments c
      where c.status = 'lolos' and c.post_id = any(${ids}) order by c.created_at asc`) as any[] : []
    const igMentions = ids.length ? (await q`select post_id, username from unsaid_instagram_mentions where post_id = any(${ids}) order by username`) as any[] : []
    return {
      posts: page.map((row) => ({
        instagramMentions: igMentions.filter((m) => m.post_id === row.id).map((m) => m.username),
        id: row.id, text: row.text, category: row.category, color: row.color, alias: row.alias,
        campus: row.kampus_nama || undefined, at: new Date(row.created_at).getTime(), reports: row.reports,
        ownerId: row.owner_id || undefined,
        reactions: { hati: row.hati, api: row.api, tertawa: row.tertawa }, aiScore: row.ai_score ?? undefined, aiLabel: (row.ai_label as Confession['aiLabel']) || undefined,
        comments: comments.filter((c) => c.post_id === row.id).map((c) => ({
          id: c.id, alias: c.alias, text: c.text, at: new Date(c.created_at).getTime(),
          parentId: c.parent_id || undefined, ownerId: c.owner_id || undefined, likes: c.likes || 0,
        })),
      })),
      nextCursor: rows.length > limit ? page[page.length - 1].created_at : null,
    }
  }
  async getApproved(id: string) {
    const result = await this.searchBoard({ limit: 1 })
    void result
    await ensureSchema()
    const rows = (await sql()`select id from unsaid_posts where id = ${id} and status = 'lolos'`) as any[]
    if (!rows.length) return null
    const all = await this.listApproved()
    return all.find((p) => p.id === id) || null
  }
}
