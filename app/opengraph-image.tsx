import { ImageResponse } from 'next/og'
export const alt = 'Unsaid — tulis yang tak terucap'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export default function OgImage() {
  const notes = [
    { t: 'aku kangen, tapi gengsi…', c: '#F3C3CE', r: '-4deg' },
    { t: 'pura-pura paham di kelas', c: '#C3D4DE', r: '3deg' },
    { t: 'gajian tinggal kenangan', c: '#F6DC8F', r: '-2deg' },
  ]
  return new ImageResponse((
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#FFF9EF,#FFE9D6)', fontFamily: 'sans-serif', color: '#33261B' }}>
      <div style={{ fontSize: 30, letterSpacing: 8, fontWeight: 800, color: '#C46A4A' }}>UNSAID</div>
      <div style={{ fontSize: 76, fontWeight: 800, textAlign: 'center', lineHeight: 1.08, marginTop: 18 }}>Tulis yang tak terucap.</div>
      <div style={{ fontSize: 30, color: '#6B5546', marginTop: 18 }}>Pengakuan anonim, tempel di papan, bagikan sebagai gambar.</div>
      <div style={{ display: 'flex', gap: 26, marginTop: 52 }}>
        {notes.map((n) => (
          <div key={n.t} style={{ background: n.c, transform: `rotate(${n.r})`, padding: '26px 34px', borderRadius: 10, fontSize: 30, fontWeight: 700, color: '#5A4232', boxShadow: '0 16px 34px rgba(90,60,30,.25)' }}>{n.t}</div>
        ))}
      </div>
    </div>
  ), size)
}
