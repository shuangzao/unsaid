import type { Confession } from '../domain/confession'

export type ShareFormat = 'story' | 'square'

export const CATEGORY_EMOJI: Record<string, string> = {
  Cinta: '/emoji/1f496.svg',
  'Sekolah/Kampus': '/emoji/1f393.svg',
  Kerja: '/emoji/1f4bc.svg',
  Keluarga: '/emoji/1f3e0.svg',
  Rahasia: '/emoji/1f92b.svg',
  Lucu: '/emoji/1f923.svg',
}
export const REACTION_EMOJI = {
  hati: '/emoji/2764.svg',
  peluk: '/emoji/1f917.svg',
  tertawa: '/emoji/1f602.svg',
} as const

const INK = '#33261B'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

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

export async function renderShareImage(item: Confession, format: ShareFormat): Promise<Blob> {
  const W = 1080
  const H = format === 'story' ? 1920 : 1080
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')!
  const rootStyle = getComputedStyle(document.documentElement)
  const displayFont = rootStyle.getPropertyValue('--font-display').trim() || 'Georgia'
  const bodyFont = rootStyle.getPropertyValue('--font-body').trim() || '"Plus Jakarta Sans"'
  try { await Promise.all([document.fonts.load(`600 64px ${displayFont}`), document.fonts.load(`700 34px ${bodyFont}`)]) } catch { /* fallback */ }

  ctx.fillStyle = '#FAF6EF'; ctx.fillRect(0, 0, W, H)

  const topY = format === 'story' ? 170 : 110
  ctx.textAlign = 'center'
  ctx.fillStyle = '#2E2118'
  ctx.font = `700 58px ${displayFont}, Georgia, serif`
  ctx.fillText('Unsaid', W / 2, topY)
  ctx.fillStyle = '#9A8572'
  ctx.font = `600 29px ${bodyFont}, sans-serif`
  ctx.fillText('tulis yang tak terucap', W / 2, topY + 52)

  const cardW = 880
  const maxTextH = format === 'story' ? 900 : 420
  let fontSize = 58
  let lines: string[] = []
  while (fontSize > 32) {
    ctx.font = `500 ${fontSize}px ${bodyFont}, sans-serif`
    lines = wrap(ctx, item.text, cardW - 140)
    if (lines.length * fontSize * 1.45 <= maxTextH) break
    fontSize -= 3
  }
  const lineH = fontSize * 1.45
  const cardH = Math.min(format === 'story' ? 1180 : 600, 280 + lines.length * lineH + (item.kampus ? 58 : 0))
  const cardX = (W - cardW) / 2
  const cardY = format === 'story' ? (H - cardH) / 2 + 30 : 230

  ctx.fillStyle = '#FFFDF8'
  roundRect(ctx, cardX, cardY, cardW, cardH, 28); ctx.fill()
  ctx.strokeStyle = '#E7DAC6'; ctx.lineWidth = 2
  roundRect(ctx, cardX, cardY, cardW, cardH, 28); ctx.stroke()
  ctx.fillStyle = item.color
  ctx.fillRect(cardX + 28, cardY, cardW - 56, 10)

  ctx.textAlign = 'left'
  ctx.font = `800 27px ${bodyFont}, sans-serif`
  ctx.fillStyle = '#B84A2B'
  ctx.fillText(item.category.toUpperCase(), cardX + 70, cardY + 92)

  ctx.fillStyle = '#2E2118'
  ctx.font = `500 ${fontSize}px ${bodyFont}, sans-serif`
  let ty = cardY + 190
  for (const line of lines) { ctx.fillText(line, cardX + 70, ty); ty += lineH }

  ctx.font = `600 32px ${bodyFont}, sans-serif`
  ctx.fillStyle = '#6E5B4C'
  ctx.fillText(`— ${item.alias}`, cardX + 70, cardY + cardH - (item.kampus ? 108 : 58))
  if (item.kampus) {
    ctx.font = `600 28px ${bodyFont}, sans-serif`
    ctx.fillStyle = '#96401F'
    const k = item.kampus.length > 46 ? `${item.kampus.slice(0, 45)}…` : item.kampus
    ctx.fillText(k, cardX + 70, cardY + cardH - 56)
  }

  const footY = H - (format === 'story' ? 190 : 110)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#6E5B4C'
  ctx.font = `600 32px ${bodyFont}, sans-serif`
  ctx.fillText(`Hati ${item.reactions.hati}   ·   Peluk ${item.reactions.peluk}   ·   Tertawa ${item.reactions.tertawa}`, W / 2, footY)
  ctx.fillStyle = '#9A8572'
  ctx.font = `600 29px ${bodyFont}, sans-serif`
  ctx.fillText('unsaid-shuangzao.vercel.app', W / 2, footY + 58)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'))
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.min(255, v + amt))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
