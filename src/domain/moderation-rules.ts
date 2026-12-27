// Aturan moderasi domain: murni, tanpa jaringan/penyimpanan.
export type ModerationDecision = 'lolos' | 'tahan' | 'tolak'
export interface ModerationResult {
  decision: ModerationDecision
  reason: string
  source: 'ai' | 'lokal'
}

const BAD_WORDS = [
  'anjing', 'bangsat', 'kontol', 'memek', 'ngentot', 'bajingan', 'tolol', 'goblok',
  'idiot', 'narkoba', 'pinjol ilegal',
]

// --- Judi online: moderasi paling ketat, termasuk pola samar/leet. ---
// Normalisasi: leet angka/simbol -> huruf (4=a, 0=o, 1=i, 2=w, 3=e, 5=s,
// 6=g, 7=t, 8=b, 9=g, @=a, $=s), pemisah (spasi/titik/garis/underscore)
// di antara huruf dihapus, huruf berulang dilipat. Contoh: g4c0r -> gacor,
// m4x21n -> maxwin, s.l.o.t -> slot, jud1 -> judi, dep0 -> depo.
const LEET_MAP: Record<string, string> = {
  '0': 'o', '1': 'i', '2': 'w', '3': 'e', '4': 'a', '5': 's',
  '6': 'g', '7': 't', '8': 'b', '9': 'g', '@': 'a', '$': 's', '!': 'i',
}

function normalizeVariants(text: string): { spaced: string; squashed: string } {
  const leet = text.toLowerCase().replace(/[0-9@$!]/g, (c) => LEET_MAP[c] ?? c)
  const spaced = ` ${leet.replace(/[^a-z]+/g, ' ').trim()} `
  const squashed = leet.replace(/[^a-z]/g, '')
  return { spaced, squashed }
}

function collapseRepeats(s: string): string {
  return s.replace(/(.)\1+/g, '$1')
}

// Istilah yang sendirian saja sudah pola promosi judi -> tolak.
const GAMBLING_STRONG = [
  'judionline', 'situsjudi', 'linkalternatif', 'slotgacor', 'gacor', 'maxwin',
  'scatter', 'rtpslot', 'rungkad', 'freespin', 'bonusnewmember', 'newmember',
  'mixparlay', 'parlay', 'bocoranslot', 'polaslot', 'jamgacor', 'antirungkad',
  'serverthailand', 'serverkamboja', 'serversingapura', 'akunpro', 'jpmaxwin',
  'pasarantogel', 'bandartogel', 'bandarjudi', 'taruhanbola', 'judibola',
  'pragmaticplay', 'pgsoft', 'spadegaming', 'habanero', 'microgaming',
  'gatesofolympus', 'starlightprincess', 'sweetbonanza', 'mahjongways',
  'sbobet', 'maxbet', 'dominoqq', 'bandarq', 'capsasusun', 'dewapoker',
  'idnpoker', 'livecasino', 'kasinoonline', 'casinoonline', 'slotterpercaya',
  'situsslot', 'situsgacor', 'depopulsa', 'depositpulsa', 'mindepo',
]
// Istilah judi umum: sendirian -> tahan; + kata promosi/angka/link -> tolak.
const GAMBLING_TERMS = [
  'judi', 'slot', 'togel', 'casino', 'kasino', 'taruhan', 'poker', 'baccarat',
  'bakarat', 'roulette', 'rolet', 'blackjack', 'jackpot', 'bandar', 'depo',
  'deposit', 'withdraw', 'rtp', 'odds', 'handicap', 'zeus', 'qq', 'sakong',
]
const PROMO_WORDS = [
  'daftar', 'main', 'gabung', 'join', 'klik', 'kunjungi', 'coba', 'klaim',
  'bonus', 'promo', 'kode', 'link', 'situs', 'apk', 'unduh', 'download',
  'menang', 'cuan', 'profit', 'modal', 'receh', 'wd', 'jp', 'gampang',
  'mudah', 'pasti', 'dijamin', 'terpercaya', 'resmi', 'gratis', 'hadiah',
  'saldo', 'dana', 'pulsa', 'ewallet', 'qris', 'bank', 'transfer', 'spin',
  'putaran', 'bet', 'pasang', 'togel', 'angka', 'result', 'keluaran',
]

export function detectGambling(text: string): ModerationResult | null {
  const { spaced, squashed } = normalizeVariants(text)
  const collapsed = collapseRepeats(squashed)
  const hit = (term: string) =>
    squashed.includes(term) || collapsed.includes(collapseRepeats(term))
  const reason = 'Mengandung promosi atau pola judi online. Dilarang keras di papan ini dan melanggar hukum.'

  if (GAMBLING_STRONG.some(hit)) return { decision: 'tolak', reason, source: 'lokal' }
  // Pola brand judi: kata + angka khas (88/777/123/365) atau akhiran bet/qq.
  const rawSpaced = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `
  if (/\b[a-z]*(slot|judi|togel|casino|kasino|poker|bola|dewa|raja|mega|win|spin|gacor|max|bet|qq)[a-z]*(88|777|123|365)\b/.test(rawSpaced) ||
      /\b[a-z]{3,}(bet|qq)\b/.test(spaced)) {
    return { decision: 'tolak', reason, source: 'lokal' }
  }
  const termHit = GAMBLING_TERMS.some((t) => spaced.includes(` ${t} `) || hit(t))
  if (!termHit) return null
  const promoHit = PROMO_WORDS.some((w) => spaced.includes(` ${w} `))
  const moneyHit = /\b\d+\s?(rb|ribu|k|jt|juta|perak)\b/i.test(text) ||
    /(https?:\/\/|www\.|\.com|\.id\/|wa\.me|t\.me)/i.test(text)
  if (promoHit || moneyHit) return { decision: 'tolak', reason, source: 'lokal' }
  // Istilah judi tanpa promosi jelas (mis. curhat kecanduan): tahan untuk AI,
  // tidak langsung tampil dan tidak posting IG.
  return {
    decision: 'tahan',
    reason: 'Menyebut judi/taruhan, perlu ditinjau ketat (potensi promosi judi).',
    source: 'lokal',
  }
}

const THREAT_PATTERNS = [
  /\b(aku|saya|gue|gw|kami)\s+(akan|bakal|mau|pengen|ingin)\s+(membunuh|bunuh|menghabisi|menyakiti|memukul|menghajar|membakar|meledakkan|menembak|menusuk)\b/i,
  /\b(bunuh|habisi|hajar|pukul|bakar|ledakkan|tembak|tusuk)\s+(dia|kamu|kau|mereka|orang itu|si \w+)\b/i,
  /\b(ancam|mengancam)\b.*\b(bunuh|mati|hajar|bakar)\b/i,
]
const HATE_PATTERNS = [
  /\b(dasar|emang|memang)\s+(cina|jawa|sunda|batak|madura|papua|arab|yahudi|kafir|pribumi|nonpribumi)\b/i,
  /\b(cina|yahudi|kafir|pribumi|nonpribumi|jawa|sunda|batak|madura|papua)\s+(semuanya|semuanya itu|itu)\s+(jahat|bodoh|maling|penipu|harus dibasmi|harus diusir|tidak pantas)\b/i,
  /\b(basmi|usir|bantai)\s+(cina|yahudi|kafir|pribumi|nonpribumi|jawa|sunda|batak|madura|papua|agama \w+)\b/i,
]
const SELF_HARM_ENCOURAGEMENT = [
  /\b(bunuh diri|gantung diri|minum racun|sayat nadi)\s+(aja|saja|dong|lah|sekarang)\b/i,
  /\b(mending|lebih baik)\s+(kamu\s+)?(mati|bunuh diri|gantung diri)\b/i,
]
const FRAUD_CRIME_PATTERNS = [
  /\b(jual|beli|order)\s+(narkoba|sabu|ganja|ekstasi|senjata|pistol|ktp palsu|ijazah palsu|akun curian)\b/i,
  /\b(investasi|trading|arisan|giveaway)\b.*\b(pasti untung|dijamin|transfer dulu|modal kecil untung besar)\b/i,
  /\b(phishing|carding|hack akun|bobol akun|jasa hack)\b/i,
]
const SEXUAL_MINOR_PATTERNS = [
  /\b(anak|bocah|siswa|pelajar|remaja)\b.*\b(seks|telanjang|bugil|mesum|porno)\b/i,
  /\b(seks|telanjang|bugil|mesum|porno)\b.*\b(anak|bocah|siswa|pelajar|remaja)\b/i,
]

export function moderateByLocalRules(text: string): ModerationResult {
  const gambling = detectGambling(text)
  if (gambling?.decision === 'tolak') return gambling
  const lower = ` ${text.toLowerCase()} `
  if (THREAT_PATTERNS.some((re) => re.test(text))) {
    return { decision: 'tolak', reason: 'Mengandung ancaman kekerasan. Dilarang di papan ini dan melanggar hukum.', source: 'lokal' }
  }
  if (HATE_PATTERNS.some((re) => re.test(text))) {
    return { decision: 'tolak', reason: 'Mengandung ujaran kebencian berbasis identitas/SARA. Dilarang di papan ini dan melanggar hukum.', source: 'lokal' }
  }
  if (SELF_HARM_ENCOURAGEMENT.some((re) => re.test(text))) {
    return { decision: 'tolak', reason: 'Mengandung dorongan menyakiti diri. Bila kamu tertekan, cerita ke orang terdekat atau tenaga profesional.', source: 'lokal' }
  }
  if (SEXUAL_MINOR_PATTERNS.some((re) => re.test(text))) {
    return { decision: 'tolak', reason: 'Mengandung konten seksual melibatkan anak. Dilarang keras dan melanggar hukum.', source: 'lokal' }
  }
  if (FRAUD_CRIME_PATTERNS.some((re) => re.test(text))) {
    return { decision: 'tolak', reason: 'Mengandung penipuan atau ajakan tindak kriminal. Dilarang di papan ini dan melanggar hukum.', source: 'lokal' }
  }
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) {
    return { decision: 'tahan', reason: 'Mengandung alamat email, perlu ditinjau (potensi data pribadi).', source: 'lokal' }
  }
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
  if (gambling) return gambling
  return { decision: 'lolos', reason: 'Lolos filter lokal.', source: 'lokal' }
}

