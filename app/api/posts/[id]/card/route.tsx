import { NextResponse } from 'next/server'
import { ImageResponse } from 'next/og'
import { readFile } from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import { NeonBoardRepository, neonConfigured } from '../../../../../src/infrastructure/neon-post-repository'

export const runtime = 'nodejs'
export const maxDuration = 60

const IG_GRADIENT = 'linear-gradient(90deg,#FEDA75,#FA7E1E,#D62976,#962FBF,#4F5BD5)'
const CATEGORY_ART: Record<string, { bg: string; ink: string; bar: string }> = {
  'Cinta': { bg: '#FDF0F6', ink: '#B91C5C', bar: '#E7548C' },
  'Sekolah/Kampus': { bg: '#EEF2FB', ink: '#4059A8', bar: '#5B7FD4' },
  'Kerja': { bg: '#FFF4E8', ink: '#9A5B13', bar: '#E08A2E' },
  'Keluarga': { bg: '#EAF6EF', ink: '#177245', bar: '#3FA46A' },
  'Rahasia': { bg: '#F1EEFA', ink: '#5B4B9E', bar: '#7C6BC4' },
  'Lucu': { bg: '#FFF8E1', ink: '#8A6D1F', bar: '#D9A514' },
}
function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

async function fonts() {
  const dir = path.join(process.cwd(), 'src/assets/fonts')
  const [fraunces600, fraunces700, jakarta600, jakarta800] = await Promise.all([
    readFile(path.join(dir, 'Fraunces-SemiBold.ttf')),
    readFile(path.join(dir, 'Fraunces-Bold.ttf')),
    readFile(path.join(dir, 'PlusJakartaSans-SemiBold.ttf')),
    readFile(path.join(dir, 'PlusJakartaSans-ExtraBold.ttf')),
  ])
  return [
    { name: 'Fraunces', data: fraunces600, weight: 600 as const, style: 'normal' as const },
    { name: 'Fraunces', data: fraunces700, weight: 700 as const, style: 'normal' as const },
    { name: 'Plus Jakarta Sans', data: jakarta600, weight: 600 as const, style: 'normal' as const },
    { name: 'Plus Jakarta Sans', data: jakarta800, weight: 800 as const, style: 'normal' as const },
  ]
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
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#F5F6F8', padding: 64, fontFamily: 'Plus Jakarta Sans' }}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', width: '100%', background: '#FFFFFF', border: '2px solid #E5E8EE', borderRadius: 44, boxShadow: '0 34px 70px rgba(16,24,40,.18)', padding: '0 64px 48px', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -190, right: -190, width: 560, height: 560, borderRadius: 999, background: art.bg, display: 'flex' }} />
        {rings.map((size, i) => (
          <div key={size} style={{ position: 'absolute', top: 90 - size / 2, right: 90 - size / 2, width: size, height: size, borderRadius: 999, display: 'flex',
            border: i === 1 ? '14px solid #D62976' : `4px solid ${art.bar}`, opacity: 0.72 - i * 0.14 }} />
        ))}
        <div style={{ position: 'absolute', right: 28, bottom: 150, fontFamily: 'Fraunces', fontSize: 340, fontWeight: 700, color: art.bar, opacity: 0.1, display: 'flex' }}>”</div>
        <div style={{ position: 'absolute', inset: 20, border: `3px solid ${art.bg}`, borderRadius: 32, display: 'flex' }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 12, background: IG_GRADIENT, display: 'flex' }} />
        <div style={{ position: 'absolute', top: 196, right: 56, transform: `rotate(${stampRotate}deg)`, border: `4px solid ${art.ink}`, borderRadius: 12, padding: '8px 20px', fontSize: 25, fontWeight: 800, letterSpacing: 4, color: art.ink, opacity: 0.62, display: 'flex' }}>
          {post.category.split('/')[0].toUpperCase()}
        </div>
        <div style={{ marginTop: 64, display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 72, height: 72, borderRadius: 22, background: IG_GRADIENT, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 800 }}>U</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -1, color: '#111318', display: 'flex' }}>Unsaid</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#8A919E', display: 'flex' }}>Tulis yang tak terucap</div>
          </div>
          <div style={{ marginLeft: 'auto', fontSize: 23, fontWeight: 800, color: art.ink, background: art.bg, borderRadius: 999, padding: '10px 20px', display: 'flex' }}>{post.category}</div>
        </div>
        <div style={{ marginTop: 72, fontSize, fontWeight: 600, lineHeight: 1.45, color: '#111318', display: 'flex' }}>{post.text}</div>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 62, height: 62, borderRadius: 999, background: IG_GRADIENT, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 54, height: 54, borderRadius: 999, background: '#FFFFFF', color: '#111318', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800 }}>{(post.alias || 'A').trim().charAt(0).toUpperCase()}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ fontSize: 31, fontWeight: 800, color: '#111318', display: 'flex' }}>{post.alias}</div>
              {post.campus ? <div style={{ fontSize: 24, fontWeight: 600, color: '#8A919E', display: 'flex' }}>{post.campus.slice(0, 52)}</div> : null}
            </div>
          </div>
          <div style={{ marginTop: 36, paddingTop: 28, borderTop: '2px solid #E5E8EE', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 25, fontWeight: 700, color: '#B91C5C', display: 'flex' }}>@unsaid.official.menfess</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: '#8A919E', display: 'flex' }}>No. {serial} · unsaid-shuangzao.vercel.app</div>
          </div>
        </div>
      </div>
    </div>
  ), { width: 1080, height: 1350, fonts: await fonts() })
  const png = Buffer.from(await image.arrayBuffer())
  const jpeg = await sharp(png).jpeg({ quality: 90 }).toBuffer()
  return new NextResponse(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' },
  })
}
