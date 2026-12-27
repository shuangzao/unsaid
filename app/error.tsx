'use client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main style={{ minHeight: '100dvh', background: '#E9E6DE', color: '#141311', padding: '48px 20px', fontFamily: 'Georgia, serif' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', background: '#FCFBF6', border: '1.5px solid #141311', boxShadow: '6px 6px 0 rgba(20,19,17,.85)', padding: 28 }}>
        <h1 style={{ margin: '0 0 12px', fontSize: 34 }}>Halaman ini robek.</h1>
        <p style={{ fontFamily: 'sans-serif', lineHeight: 1.65 }}>Ada yang gagal dimuat. Coba lagi, pengakuanmu tidak hilang.</p>
        <button onClick={reset} style={{ background: '#141311', color: '#FCFBF6', border: 0, padding: '12px 20px', fontWeight: 700, cursor: 'pointer' }}>
          Coba Lagi
        </button>
      </div>
    </main>
  )
}
