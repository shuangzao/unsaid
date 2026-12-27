export default function Loading() {
  return (
    <main style={{ minHeight: '100dvh', background: '#F5F6F8', color: '#111318', padding: '28px 18px', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 }}>
          <div style={{ width: 34, height: 34, borderRadius: 11, background: 'linear-gradient(45deg,#FEDA75,#FA7E1E,#D62976,#962FBF,#4F5BD5)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>U</div>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-.03em' }}>Unsaid</div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} aria-hidden="true" style={{ background: '#fff', border: '1px solid #E5E8EE', borderRadius: 20, padding: 20, marginBottom: 16, opacity: 1 - i * 0.22, boxShadow: '0 10px 28px -14px rgba(16,24,40,.16)' }}>
            <div style={{ height: 12, width: '28%', background: '#E5E8EE', borderRadius: 999, marginBottom: 16 }} />
            <div style={{ height: 16, width: '92%', background: '#EEF0F3', borderRadius: 8, marginBottom: 10 }} />
            <div style={{ height: 16, width: '74%', background: '#EEF0F3', borderRadius: 8 }} />
          </div>
        ))}
        <p style={{ fontSize: 14, color: '#8A919E' }}>Memuat papan…</p>
      </div>
    </main>
  )
}
