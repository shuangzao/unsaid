import type { Confession } from '../domain/confession'

export type ShareFormat = 'story' | 'square'

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word } else line = test
  }
  if (line) lines.push(line)
  return lines
}

function igGradient(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  g.addColorStop(0, '#FEDA75'); g.addColorStop(.3, '#FA7E1E'); g.addColorStop(.55, '#C2255C')
  g.addColorStop(.8, '#962FBF'); g.addColorStop(1, '#4F5BD5')
  return g
}

const CATEGORY_ART: Record<string, { bg: string; ink: string; bar: string }> = {
  'Cinta': { bg: '#EEF0F3', ink: '#C9CDD2', bar: '#B9C0CC' },
  'Sekolah/Kampus': { bg: '#EEF0F3', ink: '#C9CDD2', bar: '#B9C0CC' },
  'Kerja': { bg: '#EEF0F3', ink: '#C9CDD2', bar: '#B9C0CC' },
  'Keluarga': { bg: '#EEF0F3', ink: '#C9CDD2', bar: '#B9C0CC' },
  'Rahasia': { bg: '#EEF0F3', ink: '#C9CDD2', bar: '#B9C0CC' },
  'Lucu': { bg: '#EEF0F3', ink: '#C9CDD2', bar: '#B9C0CC' },
}
function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function seededRandom(seed: number) {
  let a = seed
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Kartu gambar sekelas papan: pola generatif per id, stempel kategori, bingkai dalam, nomor seri. */
export async function renderShareImage(item: Confession, format: ShareFormat): Promise<Blob> {
  const W = 1080
  const H = format === 'story' ? 1920 : 1080
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')!
  const bodyFont = getComputedStyle(document.documentElement).getPropertyValue('--font-body').trim() || '"Plus Jakarta Sans"'
  try { await document.fonts.load(`700 34px ${bodyFont}`) } catch { /* fallback */ }

  ctx.fillStyle = '#101010'; ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(255,255,255,.06)'
  for (let y = 40; y < H; y += 44) for (let x = 40; x < W; x += 44) {
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill()
  }

  const topY = format === 'story' ? 150 : 96
  ctx.fillStyle = igGradient(ctx, W / 2 - 150, topY - 64, W / 2 - 86, topY)
  roundRect(ctx, W / 2 - 150, topY - 64, 64, 64, 20); ctx.fill()
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'
  ctx.font = `800 36px ${bodyFont}, sans-serif`
  ctx.fillText('U', W / 2 - 118, topY - 20)
  ctx.textAlign = 'left'; ctx.fillStyle = '#F3F5F7'
  ctx.font = `800 52px ${bodyFont}, sans-serif`
  ctx.fillText('Unsaid', W / 2 - 66, topY - 16)
  ctx.textAlign = 'center'; ctx.fillStyle = '#8A8D91'
  ctx.font = `600 27px ${bodyFont}, sans-serif`
  ctx.fillText('Tulis yang tak terucap', W / 2, topY + 44)

  const cardW = 880
  const maxTextH = format === 'story' ? 900 : 400
  let fontSize = 56
  let lines: string[] = []
  while (fontSize > 32) {
    ctx.font = `600 ${fontSize}px ${bodyFont}, sans-serif`
    lines = wrap(ctx, item.text, cardW - 140)
    if (lines.length * fontSize * 1.45 <= maxTextH) break
    fontSize -= 3
  }
  const lineH = fontSize * 1.45
  const cardH = Math.min(format === 'story' ? 1160 : 580, 300 + lines.length * lineH + (item.campus ? 54 : 0))
  const cardX = (W - cardW) / 2
  const cardY = format === 'story' ? (H - cardH) / 2 + 40 : 240

  ctx.save()
  ctx.shadowColor = 'rgba(16,24,40,.18)'; ctx.shadowBlur = 48; ctx.shadowOffsetY = 22
  ctx.fillStyle = '#161616'; roundRect(ctx, cardX, cardY, cardW, cardH, 36); ctx.fill()
  ctx.restore()
  ctx.strokeStyle = '#E2E5EA'; ctx.lineWidth = 2; roundRect(ctx, cardX, cardY, cardW, cardH, 36); ctx.stroke()
  const art = CATEGORY_ART[item.category] || CATEGORY_ART['Rahasia']
  const seed = hashSeed(item.id)
  const rand = seededRandom(seed)
  ctx.save(); roundRect(ctx, cardX, cardY, cardW, cardH, 36); ctx.clip()
  const orb = ctx.createRadialGradient(cardX + cardW - 60, cardY - 40, 20, cardX + cardW - 60, cardY - 40, 460)
  orb.addColorStop(0, art.bg); orb.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = orb; ctx.fillRect(cardX, cardY, cardW, cardH)
  // pola generatif deterministik, sama keluarga dengan kartu papan
  const pattern = seed % 4
  const cx = cardX + cardW - 90; const cy = cardY + 70
  if (pattern === 0) {
    ;[70, 128, 186, 244].forEach((r, i) => {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.strokeStyle = i === 1 ? igGradient(ctx, cx - r, cy + r, cx + r, cy - r) : art.bar
      ctx.globalAlpha = 0.75 - i * 0.14; ctx.lineWidth = i === 1 ? 13 : 4
      if (i === 2) ctx.setLineDash([8, 16]); ctx.stroke(); ctx.setLineDash([])
    })
  } else if (pattern === 1) {
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
      const d = Math.hypot(col - 7, row)
      ctx.beginPath(); ctx.arc(cardX + cardW - 330 + col * 42, cardY + 44 + row * 42, Math.max(3, 11 - d * 1.3), 0, Math.PI * 2)
      ctx.fillStyle = d < 2.6 ? igGradient(ctx, cx - 120, cy + 120, cx + 120, cy - 120) : art.bar
      ctx.globalAlpha = Math.max(0.14, 0.72 - d * 0.09); ctx.fill()
    }
  } else if (pattern === 2) {
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo(cardX + cardW - 430, cardY + 60 + i * 58)
      ctx.bezierCurveTo(cardX + cardW - 300, cardY - 30 + i * 58, cardX + cardW - 180, cardY + 150 + i * 58, cardX + 40, cardY + 30 + i * 58)
      ctx.strokeStyle = i === 1 ? igGradient(ctx, cardX + cardW - 430, cardY + 200, cardX + cardW, cardY) : art.bar
      ctx.globalAlpha = 0.75 - i * 0.14; ctx.lineWidth = i === 1 ? 11 : 4; ctx.lineCap = 'round'; ctx.stroke()
    }
  } else {
    const pts = Array.from({ length: 10 }, () => ({ x: cardX + cardW - 380 + rand() * 340, y: cardY + 30 + rand() * 300, r: 4 + rand() * 8 }))
    ctx.beginPath(); pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)))
    ctx.strokeStyle = art.bar; ctx.globalAlpha = 0.4; ctx.lineWidth = 3; ctx.stroke()
    pts.forEach((pt, i) => {
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2)
      ctx.fillStyle = i % 3 === 0 ? igGradient(ctx, pt.x - 20, pt.y + 20, pt.x + 20, pt.y - 20) : art.bar
      ctx.globalAlpha = 0.85; ctx.fill()
    })
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = igGradient(ctx, cardX, 0, cardX + cardW, 0); ctx.fillRect(cardX, cardY, cardW, 10)
  ctx.restore()
  // bingkai dalam + stempel kategori + nomor seri
  ctx.strokeStyle = art.bg; ctx.lineWidth = 3; roundRect(ctx, cardX + 18, cardY + 18, cardW - 36, cardH - 36, 26); ctx.stroke()
  ctx.save()
  ctx.translate(cardX + cardW - 150, cardY + 128); ctx.rotate((-9 + (seed % 7)) * Math.PI / 180)
  ctx.globalAlpha = 0.62; ctx.strokeStyle = art.ink; ctx.lineWidth = 3
  const stampText = item.category.split('/')[0].toUpperCase()
  ctx.font = `800 25px ${bodyFont}, sans-serif`
  const stampW = ctx.measureText(stampText).width + 44
  roundRect(ctx, -stampW / 2, -26, stampW, 52, 10); ctx.stroke()
  roundRect(ctx, -stampW / 2 - 7, -33, stampW + 14, 66, 13); ctx.lineWidth = 2; ctx.stroke()
  ctx.fillStyle = art.ink; ctx.textAlign = 'center'
  ctx.fillText(stampText.split('').join(' '), 0, 9)
  ctx.restore(); ctx.globalAlpha = 1
  ctx.textAlign = 'right'; ctx.fillStyle = '#8A8D91'; ctx.font = `700 25px ${bodyFont}, sans-serif`
  ctx.fillText(`No. ${String(seed % 10000).padStart(4, '0')}`, cardX + cardW - 70, cardY + cardH - 56)
  ctx.textAlign = 'left'

  const avX = cardX + 70; const avY = cardY + 58
  ctx.fillStyle = igGradient(ctx, avX, avY, avX + 76, avY + 76)
  ctx.beginPath(); ctx.arc(avX + 38, avY + 38, 38, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = art.bar; ctx.globalAlpha = 0.55; ctx.lineWidth = 3; ctx.setLineDash([7, 9])
  ctx.beginPath(); ctx.arc(avX + 38, avY + 38, 47, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1
  ctx.fillStyle = '#262626'; ctx.beginPath(); ctx.arc(avX + 38, avY + 38, 33, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#F3F5F7'; ctx.textAlign = 'center'
  ctx.font = `800 34px ${bodyFont}, sans-serif`
  ctx.fillText((item.alias || 'A').trim().charAt(0).toUpperCase(), avX + 38, avY + 50)
  ctx.textAlign = 'left'
  ctx.font = `700 34px ${bodyFont}, sans-serif`
  ctx.fillText(item.alias, avX + 96, avY + 34)
  ctx.fillStyle = '#8A8D91'; ctx.font = `600 27px ${bodyFont}, sans-serif`
  ctx.fillText(item.category, avX + 96, avY + 72)

  ctx.fillStyle = art.bar; ctx.globalAlpha = 0.12; ctx.textAlign = 'right'
  ctx.font = `700 300px Georgia, serif`
  ctx.fillText('”', cardX + cardW - 36, cardY + cardH - 90)
  ctx.globalAlpha = 1; ctx.textAlign = 'left'
  ctx.fillStyle = '#F3F5F7'
  ctx.font = `600 ${fontSize}px ${bodyFont}, sans-serif`
  let ty = cardY + 230
  for (const line of lines) { ctx.fillText(line, cardX + 70, ty); ty += lineH }

  if (item.campus) {
    ctx.font = `600 28px ${bodyFont}, sans-serif`
    ctx.fillStyle = '#C9CDD2'
    const k = item.campus.length > 46 ? `${item.campus.slice(0, 45)}…` : item.campus
    ctx.fillText(k, cardX + 70, cardY + cardH - 56)
  }

  const footY = H - (format === 'story' ? 180 : 104)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#C9CDD2'
  ctx.font = `600 31px ${bodyFont}, sans-serif`
  ctx.fillText(`Hati ${item.reactions.hati}   ·   Peluk ${item.reactions.peluk}   ·   Tertawa ${item.reactions.tertawa}`, W / 2, footY)
  ctx.fillStyle = '#8A8D91'
  ctx.font = `600 28px ${bodyFont}, sans-serif`
  ctx.fillText('@unsaid.official.menfess', W / 2, footY + 56)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'))
}
