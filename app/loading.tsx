// Skeleton gelap gaya Threads untuk semua rute: feed datar, hairline
// edge-to-edge, tanpa layar putih/kosong saat halaman dimuat.
const shimmer = {
  background: 'linear-gradient(100deg, #1E1E1E 40%, #101010 50%, #1E1E1E 60%)',
  backgroundSize: '200% 100%',
  animation: 'unsaid-shimmer 1.4s ease-in-out infinite',
} as const

export default function Loading() {
  return (
    <main style={{ minHeight: '100dvh', background: '#101010', color: '#F3F5F7', fontFamily: 'system-ui, sans-serif' }}>
      <style>{`@keyframes unsaid-shimmer { from { background-position: 120% 0; } to { background-position: -80% 0; } }
        * { -webkit-tap-highlight-color: transparent; }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`}</style>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid #262626' }}>
          <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#1C1C1C', color: '#F3F5F7', border: '1px solid #3A3A3A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>U</div>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-.03em' }}>Unsaid</div>
        </div>
        <div style={{ padding: '28px 16px 10px' }}>
          <div aria-hidden="true" style={{ ...shimmer, height: 26, width: '46%', borderRadius: 999, marginBottom: 18 }} />
          <div aria-hidden="true" style={{ ...shimmer, height: 44, width: '88%', borderRadius: 12, marginBottom: 12 }} />
          <div aria-hidden="true" style={{ ...shimmer, height: 44, width: '62%', borderRadius: 12, marginBottom: 24 }} />
        </div>
        <div role="status" aria-label="Memuat halaman">
          {[
            ['92%', '74%', '55%'],
            ['84%', '63%'],
            ['95%', '80%', '48%'],
            ['88%', '66%'],
          ].map((lines, i) => (
            <div key={i} aria-hidden="true" style={{
              display: 'flex', gap: 12, borderBottom: '1px solid #262626',
              padding: '16px', opacity: 1 - i * 0.16,
            }}>
              <div style={{ ...shimmer, flex: 'none', width: 36, height: 36, borderRadius: '50%' }} />
              <div style={{ flex: 1, minWidth: 0, paddingTop: 2 }}>
                <div style={{ ...shimmer, height: 12, width: '30%', borderRadius: 8, marginBottom: 10 }} />
                {lines.map((w, j) => (
                  <div key={j} style={{ ...shimmer, height: 15, width: w, borderRadius: 8, marginBottom: j === lines.length - 1 ? 2 : 10 }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
