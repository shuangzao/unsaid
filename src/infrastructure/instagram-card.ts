// Infrastructure (server-only): kartu gambar editorial hitam-putih rasa kertas
// untuk posting Instagram. SVG ringan -> JPEG via sharp.
import sharp from 'sharp'
import { readFile } from 'fs/promises'
import path from 'path'

let fontCssCache: string | null = null
async function fontCss(): Promise<string> {
  if (fontCssCache) return fontCssCache
  const dir = path.join(process.cwd(), 'src/assets/fonts')
  const faces: Array<[string, number, string]> = [
    ['Fraunces', 600, 'Fraunces-SemiBold.ttf'],
    ['Fraunces', 700, 'Fraunces-Bold.ttf'],
    ['Plus Jakarta Sans', 600, 'PlusJakartaSans-SemiBold.ttf'],
    ['Plus Jakarta Sans', 800, 'PlusJakartaSans-ExtraBold.ttf'],
  ]
  const parts: string[] = []
  for (const [family, weight, file] of faces) {
    const data = await readFile(path.join(dir, file))
    parts.push(`@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/ttf;base64,${data.toString('base64')}) format('truetype');}`)
  }
  fontCssCache = parts.join('')
  return fontCssCache
}

export interface CardPost {
  text: string
  category: string
  alias: string
  campus?: string
  at: number
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (test.length > maxChars && line) { lines.push(line); line = word } else line = test
  }
  if (line) lines.push(line)
  return lines
}

export async function renderInstagramCard(post: CardPost): Promise<Buffer> {
  const W = 1080
  const H = 1350
  let fontSize = 62
  let lines = wrapText(post.text, 26)
  while (lines.length > 9 && fontSize > 38) {
    fontSize -= 6
    lines = wrapText(post.text, Math.round(26 * (62 / fontSize)))
  }
  const lineH = Math.round(fontSize * 1.42)
  const textY = 520
  const date = new Date(post.at).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  })
  const fibers = Array.from({ length: 900 }, (_, i) =>
    `<rect x="${(i * 373) % W}" y="${(i * 719) % H}" width="2" height="1" fill="rgba(20,19,17,.07)"/>`).join('')
  const fonts = await fontCss()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><style>${fonts}</style>
  <rect width="${W}" height="${H}" fill="#E9E6DE"/>${fibers}
  <rect x="86" y="96" width="908" height="1158" fill="rgba(20,19,17,.16)"/>
  <rect x="72" y="80" width="908" height="1158" fill="#FCFBF6" stroke="#141311" stroke-width="2"/>
  <defs><linearGradient id="ig" x1="0" x2="1"><stop offset="0" stop-color="#FA7E1E"/><stop offset=".45" stop-color="#D62976"/><stop offset=".75" stop-color="#962FBF"/><stop offset="1" stop-color="#4F5BD5"/></linearGradient></defs>
  <rect x="72" y="80" width="908" height="12" fill="url(#ig)"/>
  <defs><linearGradient id="crease" x1="0" x2="1">
    <stop offset="0" stop-color="rgba(20,19,17,0)"/><stop offset=".5" stop-color="rgba(20,19,17,.08)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/>
  </linearGradient></defs>
  <rect x="490" y="80" width="80" height="1158" fill="url(#crease)"/>
  <path d="M916 80 L980 144 L916 144 Z" fill="#E4E0D2" stroke="rgba(20,19,17,.4)"/>
  <path d="M916 80 L980 80 L980 144 Z" fill="#E9E6DE"/>
  <text x="140" y="168" font-family="'Plus Jakarta Sans', sans-serif" font-size="21" font-weight="700" letter-spacing="4" fill="#4C4A44">${esc(date.toUpperCase())}</text>
  <text x="526" y="282" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-size="104" font-weight="700" fill="#141311">Unsaid</text>
  <rect x="140" y="318" width="772" height="6" fill="url(#ig)"/><rect x="140" y="332" width="772" height="2" fill="#141311"/>
  <text x="140" y="408" font-family="'Plus Jakarta Sans', sans-serif" font-size="27" font-weight="800" letter-spacing="5" fill="#141311">${esc(post.category.toUpperCase())}</text>
  ${lines.map((line, i) => `<text x="140" y="${textY + i * lineH}" font-family="Fraunces, Georgia, serif" font-size="${fontSize}" font-weight="600" fill="#141311">${esc(line)}</text>`).join('')}
  <text x="140" y="1068" font-family="'Plus Jakarta Sans', sans-serif" font-size="27" font-weight="800" letter-spacing="3" fill="#4C4A44">— ${esc(post.alias.toUpperCase())}</text>
  ${post.campus ? `<text x="140" y="1118" font-family="'Plus Jakarta Sans', sans-serif" font-size="25" font-weight="600" fill="#4C4A44">${esc(post.campus.slice(0, 52))}</text>` : ''}
  <g transform="translate(790 1128) rotate(-4)">
    <rect x="-104" y="-30" width="208" height="54" fill="none" stroke="rgba(166,43,31,.75)" stroke-width="3"/>
    <text text-anchor="middle" y="10" font-family="'Plus Jakarta Sans', sans-serif" font-size="26" font-weight="800" letter-spacing="3" fill="rgba(166,43,31,.85)">UNSAID</text>
  </g>
  <rect x="140" y="1168" width="772" height="2" fill="#141311"/>
  <text x="526" y="1214" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="25" font-weight="600" fill="#85827A">unsaid-shuangzao.vercel.app</text>
</svg>`
  return sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer()
}
