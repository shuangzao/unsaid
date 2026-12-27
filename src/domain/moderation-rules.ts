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
  return { decision: 'lolos', reason: 'Lolos filter lokal.', source: 'lokal' }
}

