// Infrastructure (server-only): repository Neon Postgres.
// Connection string hanya dari env DATABASE_URL, publik tidak pegang kredensial.
import { neon } from '@neondatabase/serverless'
import type { Confession, NewConfessionInput } from '../domain/confession'
import type { ConfessionRepository } from '../application/ports'

export function neonConfigured(): boolean {
  return !!process.env.DATABASE_URL
}

function sql() {
  return neon(process.env.DATABASE_URL as string)
}

interface PostRow {
  id: string; text: string; category: Confession['category']; color: string
  alias: string; kampus_nama: string | null; reports: number; created_at: string
  hati: number; peluk: number; tertawa: number
}

export class NeonPostRepository implements ConfessionRepository {
  async listApproved(): Promise<Confession[]> {
    const rows = (await sql()`
      select p.id, p.text, p.category, p.color, p.alias, p.kampus_nama, p.reports, p.created_at,
        count(r.*) filter (where r.reaction = 'hati')::int as hati,
        count(r.*) filter (where r.reaction = 'peluk')::int as peluk,
        count(r.*) filter (where r.reaction = 'tertawa')::int as tertawa
      from unsaid_posts p
      left join unsaid_reactions r on r.post_id = p.id
      where p.status = 'lolos' and p.reports < 3
      group by p.id
      order by p.created_at desc
      limit 200`) as PostRow[]
    const comments = (await sql()`
      select id, post_id, alias, text, created_at from unsaid_comments
      where status = 'lolos' order by created_at asc`) as {
      id: string; post_id: string; alias: string; text: string; created_at: string
    }[]
    return rows.map((row) => ({
      id: row.id, text: row.text, category: row.category, color: row.color,
      alias: row.alias, kampus: row.kampus_nama || undefined, at: new Date(row.created_at).getTime(), reports: row.reports,
      reactions: { hati: row.hati, peluk: row.peluk, tertawa: row.tertawa },
      comments: comments.filter((c) => c.post_id === row.id)
        .map((c) => ({ id: c.id, alias: c.alias, text: c.text, at: new Date(c.created_at).getTime() })),
    }))
  }

  async create(input: NewConfessionInput, status: 'lolos' | 'tahan', reason: string): Promise<Confession> {
    const rows = (await sql()`
      insert into unsaid_posts (text, category, color, alias, kampus_nama, status, moderation_reason)
      values (${input.text}, ${input.category}, ${input.color}, ${input.alias}, ${input.kampus || null}, ${status}, ${reason})
      returning id, created_at`) as { id: string; created_at: string }[]
    return {
      id: rows[0].id, text: input.text, category: input.category, color: input.color,
      alias: input.alias, kampus: input.kampus, at: new Date(rows[0].created_at).getTime(), reports: 0,
      reactions: { hati: 0, peluk: 0, tertawa: 0 }, comments: [],
    }
  }

  async saveNotificationToken(token: string, deviceId: string): Promise<void> {
    await sql()`
      insert into unsaid_notification_tokens (token, device_id)
      values (${token}, ${deviceId})
      on conflict (token) do update set device_id = excluded.device_id, last_seen_at = now()`
  }
}
