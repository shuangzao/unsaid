import Link from 'next/link'

export type LegalSection = { heading: string; body: string[] }

const linkStyle: React.CSSProperties = { color: '#0095F6', textDecoration: 'none', fontWeight: 600 }

export default function LegalPage({ title, updated, intro, sections }: {
  title: string
  updated: string
  intro: string
  sections: LegalSection[]
}) {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '28px 20px 64px' }}>
      <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#8A8D91' }}>Unsaid</p>
      <h1 style={{ margin: '0 0 8px', fontSize: 30 }}>{title}</h1>
      <p style={{ margin: '0 0 20px', color: '#8A8D91', fontSize: 13.5 }}>Terakhir diperbarui / Last updated: {updated}</p>
      <p style={{ margin: '0 0 8px' }}>{intro}</p>
      {sections.map((section) => (
        <section key={section.heading} style={{ borderTop: '1px solid #262626', paddingTop: 18, marginTop: 18 }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph.slice(0, 48)} style={{ margin: '0 0 10px', color: '#D7D9DB' }}>{paragraph}</p>
          ))}
        </section>
      ))}
      <footer style={{ borderTop: '1px solid #262626', paddingTop: 18, marginTop: 28, display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 14 }}>
        <Link href="/" style={linkStyle}>Unsaid</Link>
        <Link href="/privacy" style={linkStyle}>Kebijakan Privasi</Link>
        <Link href="/terms" style={linkStyle}>Syarat Layanan</Link>
        <Link href="/data-deletion" style={linkStyle}>Penghapusan Data</Link>
        <Link href="/rules" style={linkStyle}>Aturan Papan</Link>
      </footer>
    </main>
  )
}
