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

const INK = '#141311'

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

  ctx.fillStyle = '#E9E6DE'; ctx.fillRect(0, 0, W, H)
  // serat kertas: bintik halus deterministik
  ctx.fillStyle = 'rgba(20,19,17,.06)'
  for (let i = 0; i < 2600; i++) { const x = (i * 373) % W; const y = (i * 719) % H; ctx.fillRect(x, y, 2, 1) }

  const topY = format === 'story' ? 170 : 110
  ctx.textAlign = 'center'
  ctx.fillStyle = '#141311'
  ctx.font = `700 58px ${displayFont}, Georgia, serif`
  ctx.fillText('Unsaid', W / 2, topY)
  ctx.fillStyle = '#85827A'
  ctx.font = `600 29px ${bodyFont}, sans-serif`
  ctx.fillText('TULIS YANG TAK TERUCAP', W / 2, topY + 52)
  const mastGrad = ctx.createLinearGradient(90, 0, W - 90, 0); mastGrad.addColorStop(0, '#FA7E1E'); mastGrad.addColorStop(.5, '#D62976'); mastGrad.addColorStop(1, '#4F5BD5'); ctx.fillStyle = mastGrad; ctx.fillRect(90, topY + 84, W - 180, 5); ctx.fillStyle = '#141311'; ctx.fillRect(90, topY + 96, W - 180, 1.5)

  const cardW = 880
  const maxTextH = format === 'story' ? 900 : 420
  let fontSize = 58
  let lines: string[] = []
  while (fontSize > 32) {
    ctx.font = `600 ${fontSize}px ${displayFont}, Georgia, serif`
    lines = wrap(ctx, item.text, cardW - 140)
    if (lines.length * fontSize * 1.45 <= maxTextH) break
    fontSize -= 3
  }
  const lineH = fontSize * 1.45
  const cardH = Math.min(format === 'story' ? 1180 : 600, 280 + lines.length * lineH + (item.campus ? 58 : 0))
  const cardX = (W - cardW) / 2
  const cardY = format === 'story' ? (H - cardH) / 2 + 30 : 230

  ctx.fillStyle = 'rgba(20,19,17,.16)'; ctx.fillRect(cardX + 14, cardY + 16, cardW, cardH)
  ctx.fillStyle = '#FCFBF6'; ctx.fillRect(cardX, cardY, cardW, cardH)
  ctx.strokeStyle = '#141311'; ctx.lineWidth = 2; ctx.strokeRect(cardX, cardY, cardW, cardH)
  const igGrad = ctx.createLinearGradient(cardX, 0, cardX + cardW, 0)
  igGrad.addColorStop(0, '#FA7E1E'); igGrad.addColorStop(.45, '#D62976'); igGrad.addColorStop(.75, '#962FBF'); igGrad.addColorStop(1, '#4F5BD5')
  ctx.fillStyle = igGrad; ctx.fillRect(cardX, cardY, cardW, 12)
  // garis bekas tekuk vertikal
  const crease = ctx.createLinearGradient(cardX + cardW * .46, 0, cardX + cardW * .54, 0)
  crease.addColorStop(0, 'rgba(20,19,17,0)'); crease.addColorStop(.5, 'rgba(20,19,17,.07)'); crease.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = crease; ctx.fillRect(cardX + cardW * .46, cardY, cardW * .08, cardH)
  // lipatan sudut dog-ear
  ctx.beginPath(); ctx.moveTo(cardX + cardW - 64, cardY); ctx.lineTo(cardX + cardW, cardY + 64); ctx.lineTo(cardX + cardW - 64, cardY + 64); ctx.closePath()
  ctx.fillStyle = '#E4E0D2'; ctx.fill(); ctx.strokeStyle = 'rgba(20,19,17,.4)'; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.beginPath(); ctx.moveTo(cardX + cardW - 64, cardY); ctx.lineTo(cardX + cardW, cardY); ctx.lineTo(cardX + cardW, cardY + 64); ctx.closePath()
  ctx.fillStyle = '#E9E6DE'; ctx.fill()

  ctx.textAlign = 'left'
  ctx.font = `800 27px ${bodyFont}, sans-serif`
  ctx.fillStyle = '#141311'
  ctx.fillText(item.category.toUpperCase(), cardX + 70, cardY + 92)

  ctx.fillStyle = '#141311'
  ctx.font = `600 ${fontSize}px ${displayFont}, Georgia, serif`
  let ty = cardY + 190
  for (const line of lines) { ctx.fillText(line, cardX + 70, ty); ty += lineH }

  ctx.font = `600 32px ${bodyFont}, sans-serif`
  ctx.fillStyle = '#4C4A44'
  ctx.fillText(`— ${item.alias}`, cardX + 70, cardY + cardH - (item.campus ? 108 : 58))
  if (item.campus) {
    ctx.font = `600 28px ${bodyFont}, sans-serif`
    ctx.fillStyle = '#141311'
    const k = item.campus.length > 46 ? `${item.campus.slice(0, 45)}…` : item.campus
    ctx.fillText(k, cardX + 70, cardY + cardH - 56)
  }

  // cap stempel kecil
  ctx.save(); ctx.translate(cardX + cardW - 150, cardY + cardH - 74); ctx.rotate(-0.06)
  ctx.strokeStyle = 'rgba(166,43,31,.75)'; ctx.lineWidth = 3; ctx.strokeRect(-104, -30, 208, 52)
  ctx.fillStyle = 'rgba(166,43,31,.8)'; ctx.textAlign = 'center'; ctx.font = `800 25px ${bodyFont}, sans-serif`
  ctx.fillText('UNSAID', 0, 9); ctx.restore()
  const footY = H - (format === 'story' ? 190 : 110)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#4C4A44'
  ctx.font = `600 32px ${bodyFont}, sans-serif`
  ctx.fillText(`Hati ${item.reactions.hati}   ·   Peluk ${item.reactions.peluk}   ·   Tertawa ${item.reactions.tertawa}`, W / 2, footY)
  ctx.fillStyle = '#85827A'
  ctx.font = `600 29px ${bodyFont}, sans-serif`
  ctx.fillText('unsaid-shuangzao.vercel.app', W / 2, footY + 58)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/png'))
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.min(255, v + amt))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
