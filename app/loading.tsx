export default function Loading() {
  return (
    <main style={{ minHeight: '100dvh', background: '#E9E6DE', color: '#141311', padding: '48px 20px', fontFamily: 'Georgia, serif' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <div style={{ fontSize: 44, fontWeight: 700 }}>Unsaid</div>
        <div style={{ borderTop: '6px solid #141311', borderBottom: '1.5px solid #141311', height: 12, margin: '14px 0 28px' }} />
        {[0, 1, 2].map((i) => (
          <div key={i} aria-hidden="true" style={{ background: '#FCFBF6', border: '1px solid #141311', padding: 20, marginBottom: 18, opacity: 1 - i * 0.22 }}>
            <div style={{ height: 12, width: '28%', background: '#141311', marginBottom: 16 }} />
            <div style={{ height: 18, width: '92%', background: '#D8D3C6', marginBottom: 10 }} />
            <div style={{ height: 18, width: '74%', background: '#D8D3C6' }} />
          </div>
        ))}
        <p style={{ fontFamily: 'sans-serif', fontSize: 14 }}>Memuat papan…</p>
      </div>
    </main>
  )
}
