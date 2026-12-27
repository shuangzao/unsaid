export type Category = 'Cinta' | 'Sekolah/Kampus' | 'Kerja' | 'Keluarga' | 'Rahasia' | 'Lucu'
export type ReactionKey = 'hati' | 'api' | 'tertawa'

export interface CommentItem { id: string; alias: string; text: string; at: number; parentId?: string; ownerId?: string; readAt?: number; likes?: number }
export interface Confession {
  id: string
  text: string
  category: Category
  color: string
  alias: string
  at: number
  reactions: Record<ReactionKey, number>
  comments: CommentItem[]
  reports: number
  seed?: boolean
  campus?: string
  ownerId?: string
  status?: 'lolos' | 'tahan' | 'tolak'
  moderationReason?: string
  igMediaId?: string
  aiScore?: number
  aiLabel?: 'pedas' | 'terasa' | 'menyentuh' | 'lucu' | 'biasa'
  instagramMentions?: string[]
}

export const CATEGORIES: Category[] = ['Cinta', 'Sekolah/Kampus', 'Kerja', 'Keluarga', 'Rahasia', 'Lucu']
export const CARD_COLORS = [
  { name: 'Hitam', value: '#1C1C1C' },
  { name: 'Abu gelap', value: '#262626' },
  { name: 'Abu', value: '#333333' },
  { name: 'Abu tua', value: '#3A3A3A' },
  { name: 'Pink gelap', value: '#3A1F2B' },
]
export const MAX_CONFESSION_LENGTH = 500

const seedNow = Date.now()
export const SEED_CONFESSIONS: Confession[] = [
  { id: 'seed-1', seed: true, text: 'Contoh: aku masih nyimpan chat lama dia, bukan karena berharap, cuma belum tega hapus kenangan yang pernah bikin senyum tiap hari.', category: 'Cinta', color: '#262626', alias: 'Anonim', at: seedNow - 1000 * 60 * 42, reactions: { hati: 128, api: 64, tertawa: 3 }, reports: 0, comments: [{ id: 'c1', alias: 'Anonim', text: 'Pelan-pelan aja, hapus pas sudah siap.', at: seedNow - 1000 * 60 * 30, likes: 12 }, { id: 'c1r', alias: 'Anonim', text: 'Setuju, gak usah buru-buru.', at: seedNow - 1000 * 60 * 24, parentId: 'c1', likes: 3 }] },
  { id: 'seed-2', seed: true, text: 'Contoh: pura-pura paham materi di kelas, padahal di kepala cuma mikir nanti makan apa. Pulang-pulang tetap belajar sendiri sampai malam.', category: 'Sekolah/Kampus', color: '#333333', alias: 'Mahasiswa Lelah', at: seedNow - 1000 * 60 * 60 * 3, reactions: { hati: 86, api: 41, tertawa: 57 }, reports: 0, comments: [] },
  { id: 'seed-3', seed: true, text: 'Contoh: di kantor aku yang paling sering bilang “siap, aman”, padahal di dalam hati lagi ngitung sisa tenaga dan sisa tanggal tua.', category: 'Kerja', color: '#2E2A20', alias: 'Anonim', at: seedNow - 1000 * 60 * 60 * 7, reactions: { hati: 203, api: 97, tertawa: 44 }, reports: 0, comments: [{ id: 'c2', alias: 'Teman Seperjuangan', text: 'Kita semua lagi akting kuat.', at: seedNow - 1000 * 60 * 60 * 6 }] },
  { id: 'seed-4', seed: true, text: 'Contoh: tiap ibu nanya “sudah makan?”, aku jawab sudah, padahal baru minum air putih. Bukan bohong, cuma gak mau beliau kepikiran.', category: 'Keluarga', color: '#1C1C1C', alias: 'Anak Rantau', at: seedNow - 1000 * 60 * 60 * 12, reactions: { hati: 312, api: 188, tertawa: 2 }, reports: 0, comments: [] },
  { id: 'seed-5', seed: true, text: 'Contoh: rahasia kecilku, aku latihan ngomong di depan kaca sebelum presentasi, lengkap pakai gaya tangan kayak pembicara seminar.', category: 'Rahasia', color: '#3A3A3A', alias: 'Anonim', at: seedNow - 1000 * 60 * 60 * 20, reactions: { hati: 74, api: 29, tertawa: 91 }, reports: 0, comments: [] },
  { id: 'seed-6', seed: true, text: 'Contoh: aku pernah sok sibuk angkat telepon biar gak disuruh angkat galon. Maaf ya, galonnya akhirnya tetap aku yang angkat juga.', category: 'Lucu', color: '#1C1C1C', alias: 'Si Paling Sibuk', at: seedNow - 1000 * 60 * 60 * 30, reactions: { hati: 58, api: 12, tertawa: 176 }, reports: 0, comments: [{ id: 'c3', alias: 'Anonim', text: 'Karma galon itu nyata.', at: seedNow - 1000 * 60 * 60 * 28 }] },
  { id: 'seed-7', seed: true, text: 'Contoh: aku bilang ke teman sudah move on, tapi tiap dengar lagu tertentu masih langsung ingat dia. Move on-nya bertahap ternyata.', category: 'Cinta', color: '#2E2A20', alias: 'Anonim', at: seedNow - 1000 * 60 * 60 * 44, reactions: { hati: 154, api: 88, tertawa: 9 }, reports: 0, comments: [] },
  { id: 'seed-8', seed: true, text: 'Contoh: tabungan pertamaku bukan buat gaya, tapi buat jaga-jaga kalau keluarga butuh. Rasanya bangga walau jumlahnya belum seberapa.', category: 'Keluarga', color: '#262626', alias: 'Pelan Tapi Pasti', at: seedNow - 1000 * 60 * 60 * 52, reactions: { hati: 267, api: 73, tertawa: 1 }, reports: 0, comments: [] },
]


export interface NewConfessionInput {
  deviceId?: string
  text: string
  category: Category
  color: string
  alias: string
  campus?: string
  instagramMentions?: string[]
}

export function totalReactions(item: Confession): number {
  return item.reactions.hati + item.reactions.api + item.reactions.tertawa
}

export function isVisibleOnBoard(item: Confession): boolean {
  return item.reports < 3
}

export const REPORT_HIDE_THRESHOLD = 3
export const POST_COOLDOWN_MS = 30_000
export const MIN_CONFESSION_LENGTH = 10

export function extractMentions(text: string): string[] {
  return [...new Set([...text.matchAll(/@([A-Za-z0-9_]{2,24})/g)].map((m) => m[1]))].slice(0, 10)
}
export function extractHashtags(text: string): string[] {
  return [...new Set([...text.matchAll(/#([A-Za-z0-9_]{2,30})/g)].map((m) => m[1].toLowerCase()))].slice(0, 10)
}

export const INSTAGRAM_USERNAME_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9._]{0,28}[a-zA-Z0-9])?$/
export function isValidInstagramUsername(value: string): boolean {
  return INSTAGRAM_USERNAME_PATTERN.test(value) && !value.includes('..')
}
