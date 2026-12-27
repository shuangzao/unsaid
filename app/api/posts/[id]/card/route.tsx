import { NextResponse } from 'next/server'
import { ImageResponse } from 'next/og'
import { PNG } from 'pngjs'
import { encode as encodeJpeg } from 'jpeg-js'
import { NeonBoardRepository, neonConfigured } from '../../../../../src/infrastructure/neon-post-repository'

export const runtime = 'nodejs'
export const maxDuration = 60

// Kartu IG gaya Threads dark: full-bleed hitam, header penulis seperti feed,
// teks pengakuan jadi bintang, hairline abu gelap, tanpa ornamen rame.
const BG = '#101010'
const INK = '#F3F5F7'
const MUTED = '#8A8D93'
const LINE = '#262626'
const BLUE = '#0095F6'
const AVATAR_COLORS = ['#263238', '#37505C', '#5E7A6B', '#8C6D4F', '#6B5B73']

// Font diambil dari repo publik: fs/sharp tidak tersedia di Cloudflare
// Workers, dan ImageResponse (satori) butuh ArrayBuffer font.
const FONT_BASE = 'https://raw.githubusercontent.com/shuangzao/unsaid/main/src/assets/fonts'
let fontsPromise: Promise<{ name: string; data: ArrayBuffer; weight: 600 | 800; style: 'normal' }[]> | null = null
function fonts() {
  if (!fontsPromise) {
    const load = async (file: string) => {
      const res = await fetch(`${FONT_BASE}/${file}`)
      if (!res.ok) throw new Error(`font ${file} HTTP ${res.status}`)
      return res.arrayBuffer()
    }
    fontsPromise = Promise.all([
      load('PlusJakartaSans-SemiBold.ttf'),
      load('PlusJakartaSans-ExtraBold.ttf'),
    ]).then(([jakarta600, jakarta800]) => [
      { name: 'Plus Jakarta Sans', data: jakarta600, weight: 600 as const, style: 'normal' as const },
      { name: 'Plus Jakarta Sans', data: jakarta800, weight: 800 as const, style: 'normal' as const },
    ]).catch((e) => { fontsPromise = null; throw e })
  }
  return fontsPromise
}

// Avatar inisial nama: lingkaran bersih warna tenang deterministik dari
// alias, huruf inisial putih di tengah. Sama seperti avatar di web.
const AVATAR_BG = ['#37505C', '#5E7A6B', '#8C6D4F', '#6B5B73', '#4A5D8F', '#7A4A4A']
function initialsOf(name: string): string {
  const words = (name || 'Anonim').replace(/^@/, '').trim().split(/\s+/).filter(Boolean)
  const letters = words.slice(0, 2).map((w) => (w.match(/[\p{L}\p{N}]/u)?.[0] || '')).join('')
  return (letters || 'A').toUpperCase()
}
function avatarColor(name: string): string {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (Math.imul(h, 31) + name.charCodeAt(i)) >>> 0
  return AVATAR_BG[h % AVATAR_BG.length]
}

function relativeTime(at: number): string {
  const diff = Date.now() - at
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'baru saja'
  if (minutes < 60) return `${minutes} mnt`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} hari`
  return new Date(at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' })
}

// Kata per kata agar mention/hashtag biru dan teks membungkus rapi di satori.
function richText(text: string, fontSize: number) {
  const paragraphs = text.split(/\n+/).filter((p) => p.trim())
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: Math.round(fontSize * 0.55) }}>
      {paragraphs.map((paragraph, pi) => (
        <div key={pi} style={{ display: 'flex', flexWrap: 'wrap', fontSize, fontWeight: 600, lineHeight: 1.38, letterSpacing: -0.5 }}>
          {paragraph.split(/\s+/).filter(Boolean).map((word, wi) => (
            <span key={wi} style={{
              display: 'flex',
              marginRight: Math.round(fontSize * 0.28),
              color: /^[@#][\w.]+/.test(word) ? BLUE : INK,
            }}>{word}</span>
          ))}
        </div>
      ))}
    </div>
  )
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!neonConfigured()) return NextResponse.json({ ok: false }, { status: 404 })
  const post = await new NeonBoardRepository().getApprovedCard(id)
  if (!post) return NextResponse.json({ ok: false }, { status: 404 })
  const len = post.text.length
  const fontSize = len <= 60 ? 88 : len <= 120 ? 70 : len <= 200 ? 58 : len <= 320 ? 48 : 42
  const mentions: string[] = (post as { instagramMentions?: string[] }).instagramMentions || []
  const image = new ImageResponse((
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: BG, padding: '72px 72px 60px', fontFamily: 'Plus Jakarta Sans' }}>
      {/* Header penulis ala feed Threads */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        <div style={{ width: 88, height: 88, borderRadius: 999, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: avatarColor(post.alias || 'Anonim'), color: '#FFFFFF', fontSize: initialsOf(post.alias || 'Anonim').length > 1 ? 34 : 40, fontWeight: 800 }}>{initialsOf(post.alias || 'Anonim')}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
            <span style={{ display: 'flex', fontSize: 42, fontWeight: 800, letterSpacing: -0.5, color: INK }}>{post.alias || 'Anonim'}</span>
            <span style={{ display: 'flex', fontSize: 30, fontWeight: 600, color: MUTED }}>{relativeTime(post.at)}</span>
          </div>
          <div style={{ display: 'flex', fontSize: 29, fontWeight: 600, color: MUTED }}>
            {post.campus ? post.campus.slice(0, 46) : 'Pengakuan anonim'}
          </div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', fontSize: 27, fontWeight: 600, color: MUTED, border: `2px solid ${LINE}`, borderRadius: 999, padding: '10px 24px' }}>
          {post.category}
        </div>
      </div>
      <div style={{ marginTop: 48, height: 2, background: LINE, display: 'flex' }} />

      {/* Teks bintang, di tengah ruang */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingTop: 40, paddingBottom: 40 }}>
        {richText(post.text, fontSize)}
        {mentions.length ? (
          <div style={{ marginTop: 44, display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {mentions.slice(0, 6).map((username) => (
              <span key={username} style={{ display: 'flex', fontSize: 34, fontWeight: 600, color: BLUE }}>@{username}</span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Footer brand */}
      <div style={{ height: 2, background: LINE, display: 'flex' }} />
      <div style={{ marginTop: 36, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
          <span style={{ display: 'flex', fontSize: 36, fontWeight: 800, letterSpacing: -0.5, color: INK }}>Unsaid</span>
          <span style={{ display: 'flex', fontSize: 25, fontWeight: 600, color: MUTED }}>@unsaid.official.menfess</span>
        </div>
        <div style={{ display: 'flex', fontSize: 23, fontWeight: 600, color: MUTED }}>unsaid.dadanhidayt0.workers.dev</div>
      </div>
    </div>
  ), { width: 1080, height: 1350, fonts: await fonts() })
  // Instagram hanya menerima JPEG; ImageResponse menghasilkan PNG.
  // Konversi murni JS (pngjs + jpeg-js) agar jalan di Workers maupun Node.
  const png = PNG.sync.read(Buffer.from(await image.arrayBuffer()))
  const jpeg = encodeJpeg({ data: png.data, width: png.width, height: png.height }, 90)
  return new NextResponse(new Uint8Array(jpeg.data), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(jpeg.data.length),
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
