// Aturan moderasi domain: murni, tanpa jaringan/penyimpanan.
export type ModerationDecision = 'lolos' | 'tahan' | 'tolak'
export interface ModerationResult {
  decision: ModerationDecision
  reason: string
  source: 'ai' | 'lokal'
}

const BAD_WORDS = [
  'anjing', 'bangsat', 'kontol', 'memek', 'ngentot', 'bajingan', 'tolol', 'goblok',
  'idiot', 'narkoba', 'judi online', 'slot gacor', 'pinjol ilegal',
]

export function moderateByLocalRules(text: string): ModerationResult {
  const lower = ` ${text.toLowerCase()} `
  if (BAD_WORDS.some((w) => lower.includes(w))) {
    return { decision: 'tolak', reason: 'Mengandung kata kasar/pelecehan.', source: 'lokal' }
  }
  // Meragukan -> tahan di antrean, jangan langsung tampil.
  if (/(https?:\/\/|www\.|\.com|\.id\/|wa\.me|t\.me)/i.test(text)) {
    return { decision: 'tahan', reason: 'Mengandung tautan, perlu ditinjau (potensi spam promosi).', source: 'lokal' }
  }
  if (/(\+?62|0)8\d{8,12}/.test(text.replace(/[\s-]/g, ''))) {
    return { decision: 'tahan', reason: 'Mengandung nomor telepon, perlu ditinjau (potensi doxing).', source: 'lokal' }
  }
  if (/\b\d{16}\b/.test(text.replace(/[\s-]/g, ''))) {
    return { decision: 'tahan', reason: 'Mengandung deret angka panjang, perlu ditinjau (potensi data pribadi).', source: 'lokal' }
  }
  if (/(.)\1{7,}/.test(text)) {
    return { decision: 'tahan', reason: 'Pola berulang mencurigakan, perlu ditinjau (potensi spam).', source: 'lokal' }
  }
  return { decision: 'lolos', reason: 'Lolos filter lokal.', source: 'lokal' }
}

