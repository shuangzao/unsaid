'use client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main style={{ minHeight: '100dvh', background: '#101010', color: '#F3F5F7', padding: '48px 18px', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 560, margin: '0 auto', background: '#fff', border: '1px solid #E2E5EA', borderRadius: 24, boxShadow: '0 22px 48px -18px rgba(16,24,40,.28)', padding: 28 }}>
        <h1 style={{ margin: '0 0 12px', fontSize: 28, letterSpacing: '-.02em' }}>Ada yang gagal dimuat.</h1>
        <p style={{ lineHeight: 1.65, color: '#474E5A' }}>Coba lagi, pengakuanmu tidak hilang.</p>
        <button onClick={reset} style={{ background: '#F3F5F7', color: '#101010', border: 0, borderRadius: 999, padding: '12px 22px', fontWeight: 700, cursor: 'pointer' }}>
          Coba Lagi
        </button>
      </div>
    </main>
  )
}
