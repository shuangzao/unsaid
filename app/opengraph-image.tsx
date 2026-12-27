import { ImageResponse } from 'next/og'
export const alt = 'Unsaid — tulis yang tak terucap'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export default function OgImage() {
  return new ImageResponse((
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#E9E6DE', color: '#141311', fontFamily: 'Georgia, serif', padding: '54px 72px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, letterSpacing: 4, fontFamily: 'sans-serif', fontWeight: 700, borderBottom: '2px solid #141311', paddingBottom: 16 }}>
        <span>EDISI PENGAKUAN ANONIM</span><span>SURAT PEMBACA</span>
      </div>
      <div style={{ fontSize: 118, fontWeight: 700, letterSpacing: -2, marginTop: 26 }}>Unsaid</div>
      <div style={{ borderTop: '6px solid #141311', borderBottom: '1.5px solid #141311', height: 12, marginTop: 10 }} />
      <div style={{ fontSize: 54, fontStyle: 'italic', marginTop: 36, lineHeight: 1.15 }}>Tulis yang tak terucap.</div>
      <div style={{ fontSize: 27, fontFamily: 'sans-serif', color: '#4C4A44', marginTop: 20 }}>Pengakuan anonim di papan kertas — reaksi, komentar, bagikan sebagai gambar.</div>
    </div>
  ), size)
}
