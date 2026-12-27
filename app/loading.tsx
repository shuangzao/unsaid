const shimmer = {
  background: 'linear-gradient(100deg, #EEF0F3 40%, #F4F5F7 50%, #EEF0F3 60%)',
  backgroundSize: '200% 100%',
  animation: 'unsaid-shimmer 1.4s ease-in-out infinite',
} as const

export default function Loading() {
  return (
    <main style={{ minHeight: '100dvh', background: '#F4F5F7', color: '#16181D', padding: '28px 18px', fontFamily: 'system-ui, sans-serif' }}>
      <style>{`@keyframes unsaid-shimmer { from { background-position: 120% 0; } to { background-position: -80% 0; } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`}</style>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 34 }}>
          <div style={{ width: 34, height: 34, borderRadius: 11, background: 'linear-gradient(45deg,#FEDA75,#FA7E1E,#D62976,#962FBF,#4F5BD5)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>U</div>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-.03em' }}>Unsaid</div>
        </div>
        <div aria-hidden="true" style={{ ...shimmer, height: 26, width: '46%', borderRadius: 999, marginBottom: 18 }} />
        <div aria-hidden="true" style={{ ...shimmer, height: 44, width: '88%', borderRadius: 12, marginBottom: 12 }} />
        <div aria-hidden="true" style={{ ...shimmer, height: 44, width: '62%', borderRadius: 12, marginBottom: 34 }} />
        {[
          { lines: ['92%', '74%', '55%'], dark: true },
          { lines: ['84%', '63%'], dark: false },
          { lines: ['95%', '80%', '48%'], dark: false },
        ].map((card, i) => (
          <div key={i} aria-hidden="true" style={{
            background: card.dark ? '#17181D' : '#fff', border: `1px solid ${card.dark ? '#23262E' : '#E2E5EA'}`,
            borderRadius: 20, padding: 20, marginBottom: 16, opacity: 1 - i * 0.18,
            boxShadow: '0 10px 28px -14px rgba(16,24,40,.16)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', padding: 2.5, background: 'linear-gradient(45deg,#FEDA75,#FA7E1E,#D62976,#962FBF,#4F5BD5)' }}>
                <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: card.dark ? '#17181D' : '#fff' }} />
              </div>
              <div style={{ ...shimmer, height: 12, width: '26%', borderRadius: 999 }} />
              <div style={{ ...shimmer, height: 22, width: 74, borderRadius: 999, marginLeft: 'auto' }} />
            </div>
            {card.lines.map((w, j) => (
              <div key={j} style={{ ...shimmer, height: 16, width: w, borderRadius: 8, marginBottom: j === card.lines.length - 1 ? 0 : 10 }} />
            ))}
          </div>
        ))}
        <p style={{ fontSize: 14, color: '#68707E' }}>Memuat papan…</p>
      </div>
    </main>
  )
}
