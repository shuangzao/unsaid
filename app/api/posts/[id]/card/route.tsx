import { NextResponse } from 'next/server'
import { ImageResponse } from 'next/og'
import { PNG } from 'pngjs'
import { encode as encodeJpeg } from 'jpeg-js'
import { NeonBoardRepository, neonConfigured } from '../../../../../src/infrastructure/neon-post-repository'

export const runtime = 'nodejs'
export const maxDuration = 60

const IG_GRADIENT = 'linear-gradient(90deg,#FEDA75,#FA7E1E,#C2255C,#962FBF,#4F5BD5)'
const CATEGORY_ART: Record<string, { bg: string; ink: string; bar: string }> = {
  'Cinta': { bg: '#EEF0F3', ink: '#474E5A', bar: '#B9C0CC' },
  'Sekolah/Kampus': { bg: '#EEF0F3', ink: '#474E5A', bar: '#B9C0CC' },
  'Kerja': { bg: '#EEF0F3', ink: '#474E5A', bar: '#B9C0CC' },
  'Keluarga': { bg: '#EEF0F3', ink: '#474E5A', bar: '#B9C0CC' },
  'Rahasia': { bg: '#EEF0F3', ink: '#474E5A', bar: '#B9C0CC' },
  'Lucu': { bg: '#EEF0F3', ink: '#474E5A', bar: '#B9C0CC' },
}
function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

// Font diambil dari repo publik: fs/sharp tidak tersedia di Cloudflare
// Workers, dan ImageResponse (satori) butuh ArrayBuffer font.
const FONT_BASE = 'https://raw.githubusercontent.com/shuangzao/unsaid/main/src/assets/fonts'
let fontsPromise: Promise<{ name: string; data: ArrayBuffer; weight: 600 | 700 | 800; style: 'normal' }[]> | null = null
function fonts() {
  if (!fontsPromise) {
    const load = async (file: string) => {
      const res = await fetch(`${FONT_BASE}/${file}`)
      if (!res.ok) throw new Error(`font ${file} HTTP ${res.status}`)
      return res.arrayBuffer()
    }
    fontsPromise = Promise.all([
      load('Fraunces-SemiBold.ttf'),
      load('Fraunces-Bold.ttf'),
      load('PlusJakartaSans-SemiBold.ttf'),
      load('PlusJakartaSans-ExtraBold.ttf'),
    ]).then(([fraunces600, fraunces700, jakarta600, jakarta800]) => [
      { name: 'Fraunces', data: fraunces600, weight: 600 as const, style: 'normal' as const },
      { name: 'Fraunces', data: fraunces700, weight: 700 as const, style: 'normal' as const },
      { name: 'Plus Jakarta Sans', data: jakarta600, weight: 600 as const, style: 'normal' as const },
      { name: 'Plus Jakarta Sans', data: jakarta800, weight: 800 as const, style: 'normal' as const },
    ]).catch((e) => { fontsPromise = null; throw e })
  }
  return fontsPromise
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  if (!neonConfigured()) return NextResponse.json({ ok: false }, { status: 404 })
  const post = await new NeonBoardRepository().getApprovedCard(id)
  if (!post) return NextResponse.json({ ok: false }, { status: 404 })
  const date = new Date(post.at).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  }).toUpperCase()
  const fontSize = post.text.length > 260 ? 42 : post.text.length > 150 ? 52 : 60
  const art = CATEGORY_ART[post.category] || CATEGORY_ART['Rahasia']
  const seed = hashSeed(post.id)
  const serial = String(seed % 10000).padStart(4, '0')
  const stampRotate = -9 + (seed % 7)
  const rings = [150, 250, 350, 450]
  const image = new ImageResponse((
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#101010', padding: 64, fontFamily: 'Plus Jakarta Sans' }}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', width: '100%', background: '#161616', border: '2px solid #262626', borderRadius: 44, boxShadow: 'none', padding: '0 64px 48px', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -190, right: -190, width: 560, height: 560, borderRadius: 999, background: art.bg, display: 'flex' }} />
        {rings.map((size, i) => (
          <div key={size} style={{ position: 'absolute', top: 90 - size / 2, right: 90 - size / 2, width: size, height: size, borderRadius: 999, display: 'flex',
            border: i === 1 ? '14px solid #C2255C' : `4px solid ${art.bar}`, opacity: 0.72 - i * 0.14 }} />
        ))}
        <div style={{ position: 'absolute', right: 28, bottom: 150, fontFamily: 'Fraunces', fontSize: 340, fontWeight: 700, color: art.bar, opacity: 0.1, display: 'flex' }}>”</div>
        <div style={{ position: 'absolute', inset: 20, border: `3px solid ${art.bg}`, borderRadius: 32, display: 'flex' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 12, background: IG_GRADIENT, display: 'flex' }} />
        <div style={{ position: 'absolute', top: 196, right: 56, transform: `rotate(${stampRotate}deg)`, border: `4px solid ${art.ink}`, borderRadius: 12, padding: '8px 20px', fontSize: 25, fontWeight: 800, letterSpacing: 4, color: art.ink, opacity: 0.62, display: 'flex' }}>
          {post.category.split('/')[0].toUpperCase()}
        </div>
        <div style={{ marginTop: 64, display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 72, height: 72, borderRadius: 999, background: '#F3F5F7', color: '#101010', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 800 }}>U</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -1, color: '#F3F5F7', display: 'flex' }}>Unsaid</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#68707E', display: 'flex' }}>Tulis yang tak terucap</div>
          </div>
          <div style={{ marginLeft: 'auto', fontSize: 23, fontWeight: 800, color: art.ink, background: art.bg, borderRadius: 999, padding: '10px 20px', display: 'flex' }}>{post.category}</div>
        </div>
        <div style={{ marginTop: 72, fontSize, fontWeight: 600, lineHeight: 1.45, color: '#F3F5F7', display: 'flex' }}>{post.text}</div>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 62, height: 62, borderRadius: 999, background: '#3A3A3A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 54, height: 54, borderRadius: 999, background: '#262626', color: '#F3F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800 }}>{(post.alias || 'A').trim().charAt(0).toUpperCase()}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontSize: 31, fontWeight: 800, color: '#F3F5F7', display: 'flex' }}>{post.alias}</div>
              {post.campus ? <div style={{ fontSize: 24, fontWeight: 600, color: '#68707E', display: 'flex' }}>{post.campus.slice(0, 52)}</div> : null}
            </div>
          </div>
          <div style={{ marginTop: 36, paddingTop: 28, borderTop: '2px solid #E2E5EA', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 25, fontWeight: 700, color: '#A61E4D', display: 'flex' }}>@unsaid.official.menfess</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#68707E', display: 'flex' }}>No. {serial} · unsaid-shuangzao.vercel.app</div>
          </div>
        </div>
      </div>
    </div>
  ), { width: 1080, height: 1350, fonts: await fonts() })
  // Instagram hanya menerima JPEG; ImageResponse menghasilkan PNG.
  // Konversi murni JS (pngjs + jpeg-js) agar jalan di Workers maupun Node.
  const png = PNG.sync.read(Buffer.from(await image.arrayBuffer()))
  const jpeg = encodeJpeg({ data: png.data, width: png.width, height: png.height }, 88)
  return new NextResponse(new Uint8Array(jpeg.data), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(jpeg.data.length),
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
