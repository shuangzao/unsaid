import { ImageResponse } from 'next/og'
export const alt = 'Unsaid — tulis yang tak terucap'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
const GRAD = 'linear-gradient(45deg,#FEDA75,#FA7E1E,#D62976,#962FBF,#4F5BD5)'
export default function OgImage() {
  return new ImageResponse((
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#101010', color: '#F3F5F7', fontFamily: 'sans-serif', padding: '64px 72px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 64, height: 64, borderRadius: 20, background: GRAD, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 800 }}>U</div>
        <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: -1 }}>Unsaid</div>
      </div>
      <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: -2, lineHeight: 1.08, marginTop: 56 }}>Tulis yang tak terucap.</div>
      <div style={{ fontSize: 30, color: '#C9CDD3', marginTop: 24, lineHeight: 1.45 }}>Pengakuan anonim — reaksi, komentar, dan bagikan sebagai gambar.</div>
      <div style={{ marginTop: 'auto', height: 8, borderRadius: 999, background: GRAD, display: 'flex' }} />
    </div>
  ), size)
}
