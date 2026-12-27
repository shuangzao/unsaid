import { NextResponse } from 'next/server'
import { z } from 'zod'
import { NeonBoardRepository, neonConfigured } from '../../../../../src/infrastructure/neon-post-repository'
import { extractHashtags, extractMentions, isValidInstagramUsername } from '../../../../../src/domain/confession'

export const runtime = 'nodejs'
export const maxDuration = 60

const bodySchema = z.object({
  deviceId: z.string().min(8).max(80),
  dryRun: z.boolean().optional(),
})

// Token terpasang adalah Facebook system-user token (Unified Login),
// jadi host yang benar graph.facebook.com, bukan graph.instagram.com.
const GRAPH_HOST = 'https://graph.facebook.com/v21.0'

async function graph(path: string, params: Record<string, string>, method: 'GET' | 'POST') {
  try {
    const url = new URL(`${GRAPH_HOST}/${path}`)
    const init: RequestInit = { method }
    if (method === 'GET') {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
    } else {
      init.headers = { 'Content-Type': 'application/x-www-form-urlencoded' }
      init.body = new URLSearchParams(params).toString()
    }
    const res = await fetch(url, init)
    const data = await res.json().catch(() => ({}))
    if (res.ok && !data.error) return { ok: true as const, data }
    const detail = data?.error
      ? `${data.error.message || `HTTP ${res.status}`}${data.error.code ? ` (code ${data.error.code}${data.error.error_subcode ? `/${data.error.error_subcode}` : ''})` : ''}`
      : `HTTP ${res.status}`
    return { ok: false as const, error: detail }
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : 'jaringan' }
  }
}

function envToken() {
  // Paste manual ke env sering menyisipkan spasi/newline/kutip/Bearer;
  // token Meta tidak pernah mengandung whitespace, jadi buang semuanya.
  const token = (process.env.INSTAGRAM_ACCESS_TOKEN || '')
    .replace(/^Bearer\s+/i, '')
    .replace(/\s+/g, '')
    .replace(/^["']+|["']+$/g, '')
  const igUserId = (process.env.INSTAGRAM_USER_ID || '').replace(/\s+/g, '').replace(/^["']+|["']+$/g, '')
  return { token, igUserId }
}

/** Media IG masih ada? Hilang hanya bila Meta tegas bilang objek tidak ada;
 *  error lain (token/jaringan) dianggap belum tahu, jangan reset. */
async function mediaExists(mediaId: string, token: string) {
  const res = await graph(mediaId, { fields: 'id,permalink', access_token: token }, 'GET')
  if (res.ok) return { exists: true as const, permalink: res.data.permalink as string | undefined }
  const gone = /does not exist|not found|unsupported get request/i.test(res.error)
    || /\(code (100|33)[)/]/.test(res.error)
  return gone ? { exists: false as const } : { exists: null as null, error: res.error }
}

/** Cek status posting IG pengakuan sendiri; media yang sudah dihapus
 *  di Instagram mereset ig_media_id agar menu menawarkan Posting ke IG lagi. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const deviceId = new URL(req.url).searchParams.get('deviceId') || ''
  if (deviceId.length < 8 || !neonConfigured()) {
    return NextResponse.json({ ok: false, error: 'Permintaan tidak valid.' }, { status: 400 })
  }
  const repo = new NeonBoardRepository()
  const post = await repo.getMine(id, deviceId)
  if (!post) return NextResponse.json({ ok: false, error: 'Pengakuan bukan milik perangkat ini.' }, { status: 403 })
  if (!post.igMediaId) return NextResponse.json({ ok: true, posted: false })
  const { token } = envToken()
  if (!token) return NextResponse.json({ ok: true, posted: true, unknown: true })
  const check = await mediaExists(post.igMediaId, token)
  if (check.exists === false) {
    await repo.clearInstagramPosted(id)
    return NextResponse.json({ ok: true, posted: false, reset: true })
  }
  return NextResponse.json({
    ok: true, posted: true, unknown: check.exists === null,
    permalink: check.exists ? check.permalink : undefined,
  })
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success || !neonConfigured()) return NextResponse.json({ ok: false, error: 'Permintaan tidak valid.' }, { status: 400 })
  // Paste manual ke env sering menyisipkan spasi/newline/kutip/Bearer;
  // token Meta tidak pernah mengandung whitespace, jadi buang semuanya.
  const token = (process.env.INSTAGRAM_ACCESS_TOKEN || '')
    .replace(/^Bearer\s+/i, '')
    .replace(/\s+/g, '')
    .replace(/^["']+|["']+$/g, '')
  const igUserId = (process.env.INSTAGRAM_USER_ID || '').replace(/\s+/g, '').replace(/^["']+|["']+$/g, '')
  if (!token || !igUserId) {
    return NextResponse.json({ ok: false, error: 'Instagram belum terhubung di server.' }, { status: 503 })
  }
  const repo = new NeonBoardRepository()
  const post = await repo.getMine(id, parsed.data.deviceId)
  if (!post) return NextResponse.json({ ok: false, error: 'Pengakuan bukan milik perangkat ini.' }, { status: 403 })
  if (post.status !== 'lolos') return NextResponse.json({ ok: false, error: 'Hanya pengakuan yang lolos moderasi bisa diposting ke Instagram.' }, { status: 422 })
  if (post.igMediaId) {
    // Anti-duplikat hanya bila medianya sungguh masih ada di Instagram;
    // yang sudah dihapus pemiliknya boleh diposting lagi.
    const check = await mediaExists(post.igMediaId, token)
    if (check.exists !== false) {
      return NextResponse.json({ ok: true, already: true, mediaId: post.igMediaId, permalink: check.exists ? check.permalink : undefined })
    }
    await repo.clearInstagramPosted(id)
  }

  const origin = new URL(req.url).origin
  const tags = [...new Set([...extractHashtags(post.text), 'unsaid', 'menfess', 'pengakuananonim'])].slice(0, 30)
  // Mention caption: yang disimpan dari editor + @username di teks yang
  // formatnya valid sebagai username Instagram.
  const mentions = [...new Set([
    ...(post.instagramMentions || []),
    ...extractMentions(post.text).filter(isValidInstagramUsername),
  ].map((u) => u.replace(/^@/, '').toLowerCase()))].slice(0, 20)
  const caption = [
    `“${post.text}”`,
    `— ${post.alias}${post.campus ? ` · ${post.campus}` : ''}`,
    '',
    ...(mentions.length ? [mentions.map((u) => `@${u}`).join(' ')] : []),
    'Tulis pengakuan anonimmu di Unsaid, link di bio.',
    tags.map((t) => `#${t}`).join(' '),
  ].join('\n')

  const container = await graph(`${igUserId}/media`, {
    image_url: `${origin}/api/posts/${id}/card.jpg`,
    caption,
    access_token: token,
  }, 'POST')
  if (!container.ok) {
    console.error('instagram container failed:', container.error)
    return NextResponse.json({ ok: false, error: `Instagram menolak membuat postingan: ${container.error}` }, { status: 502 })
  }
  const containerId = String(container.data.id)
  if (parsed.data.dryRun) {
    return NextResponse.json({ ok: true, dryRun: true, containerId })
  }
  // Tunggu container selesai diproses Meta.
  for (let i = 0; i < 10; i++) {
    const status = await graph(containerId, { fields: 'status_code', access_token: token }, 'GET')
    const code = status.ok ? status.data.status_code : ''
    if (code === 'FINISHED') break
    if (code === 'ERROR' || code === 'EXPIRED') {
      return NextResponse.json({ ok: false, error: 'Instagram gagal memproses gambar kartu.' }, { status: 502 })
    }
    await new Promise((r) => setTimeout(r, 2000))
  }
  const published = await graph(`${igUserId}/media_publish`, {
    creation_id: containerId,
    access_token: token,
  }, 'POST')
  if (!published.ok) {
    console.error('instagram publish failed:', published.error)
    return NextResponse.json({ ok: false, error: `Instagram gagal menerbitkan: ${published.error}` }, { status: 502 })
  }
  const mediaId = String(published.data.id)
  await repo.markInstagramPosted(id, mediaId)
  const permalink = await graph(mediaId, { fields: 'permalink', access_token: token }, 'GET')
  return NextResponse.json({
    ok: true,
    mediaId,
    permalink: permalink.ok ? permalink.data.permalink : undefined,
  })
}
