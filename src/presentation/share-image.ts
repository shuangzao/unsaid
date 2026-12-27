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
  g.addColorStop(0, '#FEDA75'); g.addColorStop(.3, '#FA7E1E'); g.addColorStop(.55, '#D62976')
  g.addColorStop(.8, '#962FBF'); g.addColorStop(1, '#4F5BD5')
  return g
}

/** Kartu gambar profesional: latar netral, kartu putih membulat, aksen gradien IG. */
export async function renderShareImage(item: Confession, format: ShareFormat): Promise<Blob> {
  const W = 1080
  const H = format === 'story' ? 1920 : 1080
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')!
  const bodyFont = getComputedStyle(document.documentElement).getPropertyValue('--font-body').trim() || '"Plus Jakarta Sans"'
  try { await document.fonts.load(`700 34px ${bodyFont}`) } catch { /* fallback */ }

  ctx.fillStyle = '#F5F6F8'; ctx.fillRect(0, 0, W, H)

  const topY = format === 'story' ? 150 : 96
  ctx.fillStyle = igGradient(ctx, W / 2 - 150, topY - 64, W / 2 - 86, topY)
  roundRect(ctx, W / 2 - 150, topY - 64, 64, 64, 20); ctx.fill()
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'
  ctx.font = `800 36px ${bodyFont}, sans-serif`
  ctx.fillText('U', W / 2 - 118, topY - 20)
  ctx.textAlign = 'left'; ctx.fillStyle = '#111318'
  ctx.font = `800 52px ${bodyFont}, sans-serif`
  ctx.fillText('Unsaid', W / 2 - 66, topY - 16)
  ctx.textAlign = 'center'; ctx.fillStyle = '#8A919E'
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
  ctx.fillStyle = '#FFFFFF'; roundRect(ctx, cardX, cardY, cardW, cardH, 36); ctx.fill()
  ctx.restore()
  ctx.strokeStyle = '#E5E8EE'; ctx.lineWidth = 2; roundRect(ctx, cardX, cardY, cardW, cardH, 36); ctx.stroke()
  ctx.save(); roundRect(ctx, cardX, cardY, cardW, cardH, 36); ctx.clip()
  ctx.fillStyle = igGradient(ctx, cardX, 0, cardX + cardW, 0); ctx.fillRect(cardX, cardY, cardW, 10)
  ctx.restore()

  const avX = cardX + 70; const avY = cardY + 58
  ctx.fillStyle = igGradient(ctx, avX, avY, avX + 76, avY + 76)
  ctx.beginPath(); ctx.arc(avX + 38, avY + 38, 38, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(avX + 38, avY + 38, 33, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#111318'; ctx.textAlign = 'center'
  ctx.font = `800 34px ${bodyFont}, sans-serif`
  ctx.fillText((item.alias || 'A').trim().charAt(0).toUpperCase(), avX + 38, avY + 50)
  ctx.textAlign = 'left'
  ctx.font = `700 34px ${bodyFont}, sans-serif`
  ctx.fillText(item.alias, avX + 96, avY + 34)
  ctx.fillStyle = '#8A919E'; ctx.font = `600 27px ${bodyFont}, sans-serif`
  ctx.fillText(item.category, avX + 96, avY + 72)

  ctx.fillStyle = '#111318'
  ctx.font = `600 ${fontSize}px ${bodyFont}, sans-serif`
  let ty = cardY + 230
  for (const line of lines) { ctx.fillText(line, cardX + 70, ty); ty += lineH }

  if (item.campus) {
    ctx.font = `600 28px ${bodyFont}, sans-serif`
    ctx.fillStyle = '#4B5563'
    const k = item.campus.length > 46 ? `${item.campus.slice(0, 45)}…` : item.campus
    ctx.fillText(k, cardX + 70, cardY + cardH - 56)
  }

  const footY = H - (format === 'story' ? 180 : 104)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#4B5563'
  ctx.font = `600 31px ${bodyFont}, sans-serif`
  ctx.fillText(`Hati ${item.reactions.hati}   ·   Peluk ${item.reactions.peluk}   ·   Tertawa ${item.reactions.tertawa}`, W / 2, footY)
  ctx.fillStyle = '#8A919E'
  ctx.font = `600 28px ${bodyFont}, sans-serif`
  ctx.fillText('@unsaid.official.menfess', W / 2, footY + 56)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'))
}
