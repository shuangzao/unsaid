import { NextResponse } from 'next/server'
import { ImageResponse } from 'next/og'
import { readFile } from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import { NeonBoardRepository, neonConfigured } from '../../../../../src/infrastructure/neon-post-repository'

export const runtime = 'nodejs'
export const maxDuration = 60

const IG_GRADIENT = 'linear-gradient(90deg,#FEDA75,#FA7E1E,#D62976,#962FBF,#4F5BD5)'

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
  const fontSize = post.text.length > 260 ? 44 : post.text.length > 150 ? 54 : 64
  const image = new ImageResponse((
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#E9E6DE', padding: 72, fontFamily: 'Plus Jakarta Sans' }}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', width: '100%', background: '#FCFBF6', border: '2px solid #141311', boxShadow: '14px 18px 0 rgba(20,19,17,.16)', padding: '0 68px 44px' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 12, background: IG_GRADIENT, display: 'flex' }} />
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: '46%', width: 90, background: 'linear-gradient(90deg,rgba(20,19,17,0),rgba(20,19,17,.07),rgba(255,255,255,0))', display: 'flex' }} />
        <div style={{ position: 'absolute', top: 12, right: 0, width: 0, height: 0, borderTop: '64px solid #E9E6DE', borderLeft: '64px solid #E4E0D2', display: 'flex' }} />
        <div style={{ marginTop: 58, fontSize: 21, fontWeight: 800, letterSpacing: 4, color: '#4C4A44', display: 'flex' }}>{date}</div>
        <div style={{ marginTop: 18, textAlign: 'center', fontFamily: 'Fraunces', fontSize: 104, fontWeight: 700, color: '#141311', display: 'flex', justifyContent: 'center' }}>Unsaid</div>
        <div style={{ marginTop: 22, height: 6, background: IG_GRADIENT, display: 'flex' }} />
        <div style={{ marginTop: 8, height: 2, background: '#141311', display: 'flex' }} />
        <div style={{ marginTop: 44, fontSize: 27, fontWeight: 800, letterSpacing: 5, color: '#141311', display: 'flex' }}>{post.category.toUpperCase()}</div>
        <div style={{ marginTop: 36, fontFamily: 'Fraunces', fontSize, fontWeight: 600, lineHeight: 1.42, color: '#141311', display: 'flex' }}>{post.text}</div>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 27, fontWeight: 800, letterSpacing: 3, color: '#4C4A44', display: 'flex' }}>{`— ${post.alias.toUpperCase()}`}</div>
          {post.campus ? <div style={{ marginTop: 10, fontSize: 25, fontWeight: 600, color: '#4C4A44', display: 'flex' }}>{post.campus.slice(0, 52)}</div> : null}
          <div style={{ marginTop: 26, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 25, fontWeight: 600, color: '#85827A', display: 'flex' }}>unsaid-shuangzao.vercel.app</div>
            <div style={{ border: '3px solid rgba(166,43,31,.75)', color: 'rgba(166,43,31,.85)', fontSize: 26, fontWeight: 800, letterSpacing: 3, padding: '8px 22px', transform: 'rotate(-4deg)', display: 'flex' }}>UNSAID</div>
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
