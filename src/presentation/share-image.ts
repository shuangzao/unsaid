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
  const handFont = rootStyle.getPropertyValue('--font-hand').trim() || 'Caveat'
  const bodyFont = rootStyle.getPropertyValue('--font-body').trim() || '"Plus Jakarta Sans"'
  try { await Promise.all([document.fonts.load(`600 74px ${handFont}`), document.fonts.load(`800 54px ${bodyFont}`)]) } catch { /* fallback fonts */ }

  // Background: warm cream gradient + soft colour blobs + dot grid
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#FFF9EF'); bg.addColorStop(0.55, '#FFF0DC'); bg.addColorStop(1, '#FFE3D3')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  const blobs: [number, number, number, string][] = [
    [950, 120, 420, 'rgba(255,170,190,0.55)'], [60, H - 160, 460, 'rgba(205,214,178,0.5)'],
    [980, H - 420, 320, 'rgba(255,220,140,0.55)'], [120, 420, 260, 'rgba(190,235,200,0.45)'],
  ]
  for (const [x, y, r, c] of blobs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  ctx.fillStyle = 'rgba(122,82,52,0.14)'
  for (let x = 54; x < W; x += 54) for (let y = 54; y < H; y += 54) {
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill()
  }

  const [pin, catEmoji, heart, hug, laugh] = await Promise.all([
    loadImage('/emoji/1f4cc.svg'), loadImage(CATEGORY_EMOJI[item.category]),
    loadImage(REACTION_EMOJI.hati), loadImage(REACTION_EMOJI.peluk), loadImage(REACTION_EMOJI.tertawa),
  ])

  // Brand header
  const topY = format === 'story' ? 150 : 86
  ctx.textAlign = 'center'
  ctx.drawImage(pin, W / 2 - 150, topY - 46, 58, 58)
  ctx.fillStyle = '#7A3B2E'
  ctx.font = `800 54px ${bodyFont}, sans-serif`
  ctx.fillText('Unsaid', W / 2 + 24, topY)
  ctx.fillStyle = 'rgba(107,85,70,0.9)'
  ctx.font = `600 30px ${bodyFont}, sans-serif`
  ctx.fillText('tulis yang tak terucap', W / 2, topY + 52)

  // Sticky-note card
  const cardW = 880
  const maxTextH = format === 'story' ? 980 : 470
  let fontSize = 74
  let lines: string[] = []
  while (fontSize > 34) {
    ctx.font = `600 ${fontSize}px ${handFont}, cursive`
    lines = wrap(ctx, item.text, cardW - 150)
    if (lines.length * fontSize * 1.28 <= maxTextH) break
    fontSize -= 4
  }
  const lineH = fontSize * 1.28
  const cardH = Math.min(format === 'story' ? 1240 : 640, 300 + lines.length * lineH + (item.kampus ? 64 : 0))
  const cardX = (W - cardW) / 2
  const cardY = format === 'story' ? (H - cardH) / 2 + 40 : 210

  ctx.save()
  ctx.translate(W / 2, cardY + cardH / 2)
  ctx.rotate(-0.022)
  ctx.translate(-W / 2, -(cardY + cardH / 2))
  ctx.shadowColor = 'rgba(90,55,25,0.35)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 34
  const paper = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH)
  paper.addColorStop(0, item.color); paper.addColorStop(1, shade(item.color, -14))
  ctx.fillStyle = paper
  roundRect(ctx, cardX, cardY, cardW, cardH, 26); ctx.fill()
  ctx.shadowColor = 'transparent'
  // folded corner
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.beginPath()
  ctx.moveTo(cardX + cardW - 92, cardY + cardH); ctx.lineTo(cardX + cardW, cardY + cardH - 92); ctx.lineTo(cardX + cardW, cardY + cardH)
  ctx.closePath(); ctx.fill()
  // pin
  ctx.fillStyle = '#E85D3F'
  ctx.beginPath(); ctx.arc(W / 2, cardY + 6, 42, 0, Math.PI * 2); ctx.fill()
  ctx.drawImage(pin, W / 2 - 27, cardY - 21, 54, 54)

  // category chip
  ctx.font = `800 29px ${bodyFont}, sans-serif`
  const chipText = item.category.toUpperCase()
  const chipW = ctx.measureText(chipText).width + 108
  ctx.fillStyle = 'rgba(255,255,255,0.72)'
  roundRect(ctx, cardX + 64, cardY + 72, chipW, 62, 31); ctx.fill()
  ctx.drawImage(catEmoji, cardX + 88, cardY + 84, 40, 40)
  ctx.fillStyle = '#7A3B2E'; ctx.textAlign = 'left'
  ctx.fillText(chipText, cardX + 140, cardY + 113)

  // confession text
  ctx.fillStyle = '#3A2A1E'
  ctx.font = `600 ${fontSize}px ${handFont}, cursive`
  let ty = cardY + 226
  for (const line of lines) { ctx.fillText(line, cardX + 76, ty); ty += lineH }

  // alias + kampus
  ctx.font = `700 34px ${bodyFont}, sans-serif`
  ctx.fillStyle = 'rgba(51,38,27,0.72)'
  ctx.fillText(`— ${item.alias}`, cardX + 76, cardY + cardH - (item.kampus ? 118 : 66))
  if (item.kampus) {
    ctx.font = `600 30px ${bodyFont}, sans-serif`
    ctx.fillStyle = 'rgba(122,59,46,0.9)'
    const k = item.kampus.length > 44 ? `${item.kampus.slice(0, 43)}…` : item.kampus
    ctx.fillText(k, cardX + 76, cardY + cardH - 62)
  }
  ctx.restore()

  // reactions + footer
  const footY = H - (format === 'story' ? 170 : 92)
  const parts: [HTMLImageElement, number][] = [[heart, item.reactions.hati], [hug, item.reactions.peluk], [laugh, item.reactions.tertawa]]
  ctx.font = `800 36px ${bodyFont}, sans-serif`
  const widths = parts.map(([, n]) => 52 + ctx.measureText(String(n)).width + 44)
  let rx = (W - widths.reduce((a, b) => a + b, 0)) / 2
  ctx.textAlign = 'left'
  parts.forEach(([img, n], i) => {
    ctx.drawImage(img, rx, footY - 40, 48, 48)
    ctx.fillStyle = INK
    ctx.fillText(String(n), rx + 58, footY)
    rx += widths[i]
  })
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(122,82,52,0.95)'
  ctx.font = `700 31px ${bodyFont}, sans-serif`
  ctx.fillText('unsaid-shuangzao.vercel.app', W / 2, footY + 66)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'))
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.min(255, v + amt))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
