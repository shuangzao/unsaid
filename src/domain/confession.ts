export type Category = 'Cinta' | 'Sekolah/Kampus' | 'Kerja' | 'Keluarga' | 'Rahasia' | 'Lucu'
export type ReactionKey = 'hati' | 'peluk' | 'tertawa'

export interface CommentItem { id: string; alias: string; text: string; at: number; parentId?: string; ownerId?: string; readAt?: number }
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
  kampus?: string
  ownerId?: string
  status?: 'lolos' | 'tahan' | 'tolak'
  moderationReason?: string
}

export const CATEGORIES: Category[] = ['Cinta', 'Sekolah/Kampus', 'Kerja', 'Keluarga', 'Rahasia', 'Lucu']
export const CARD_COLORS = [
  { name: 'Kuning', value: '#F6DC8F' },
  { name: 'Pink', value: '#F3C3CE' },
  { name: 'Mint', value: '#C9DDB8' },
  { name: 'Biru', value: '#C3D4DE' },
  { name: 'Ungu', value: '#D8CCE0' },
  { name: 'Peach', value: '#F2CBA6' },
]
export const MAX_CONFESSION_LENGTH = 500

const seedNow = Date.now()
export const SEED_CONFESSIONS: Confession[] = [
  { id: 'seed-1', seed: true, text: 'Contoh: aku masih nyimpan chat lama dia, bukan karena berharap, cuma belum tega hapus kenangan yang pernah bikin senyum tiap hari.', category: 'Cinta', color: '#F3C3CE', alias: 'Anonim', at: seedNow - 1000 * 60 * 42, reactions: { hati: 128, peluk: 64, tertawa: 3 }, reports: 0, comments: [{ id: 'c1', alias: 'Anonim', text: 'Pelan-pelan aja, hapus pas sudah siap.', at: seedNow - 1000 * 60 * 30 }] },
  { id: 'seed-2', seed: true, text: 'Contoh: pura-pura paham materi di kelas, padahal di kepala cuma mikir nanti makan apa. Pulang-pulang tetap belajar sendiri sampai malam.', category: 'Sekolah/Kampus', color: '#C3D4DE', alias: 'Mahasiswa Lelah', at: seedNow - 1000 * 60 * 60 * 3, reactions: { hati: 86, peluk: 41, tertawa: 57 }, reports: 0, comments: [] },
  { id: 'seed-3', seed: true, text: 'Contoh: di kantor aku yang paling sering bilang “siap, aman”, padahal di dalam hati lagi ngitung sisa tenaga dan sisa tanggal tua.', category: 'Kerja', color: '#F6DC8F', alias: 'Anonim', at: seedNow - 1000 * 60 * 60 * 7, reactions: { hati: 203, peluk: 97, tertawa: 44 }, reports: 0, comments: [{ id: 'c2', alias: 'Teman Seperjuangan', text: 'Kita semua lagi akting kuat.', at: seedNow - 1000 * 60 * 60 * 6 }] },
  { id: 'seed-4', seed: true, text: 'Contoh: tiap ibu nanya “sudah makan?”, aku jawab sudah, padahal baru minum air putih. Bukan bohong, cuma gak mau beliau kepikiran.', category: 'Keluarga', color: '#C9DDB8', alias: 'Anak Rantau', at: seedNow - 1000 * 60 * 60 * 12, reactions: { hati: 312, peluk: 188, tertawa: 2 }, reports: 0, comments: [] },
  { id: 'seed-5', seed: true, text: 'Contoh: rahasia kecilku, aku latihan ngomong di depan kaca sebelum presentasi, lengkap pakai gaya tangan kayak pembicara seminar.', category: 'Rahasia', color: '#D8CCE0', alias: 'Anonim', at: seedNow - 1000 * 60 * 60 * 20, reactions: { hati: 74, peluk: 29, tertawa: 91 }, reports: 0, comments: [] },
  { id: 'seed-6', seed: true, text: 'Contoh: aku pernah sok sibuk angkat telepon biar gak disuruh angkat galon. Maaf ya, galonnya akhirnya tetap aku yang angkat juga.', category: 'Lucu', color: '#F2CBA6', alias: 'Si Paling Sibuk', at: seedNow - 1000 * 60 * 60 * 30, reactions: { hati: 58, peluk: 12, tertawa: 176 }, reports: 0, comments: [{ id: 'c3', alias: 'Anonim', text: 'Karma galon itu nyata.', at: seedNow - 1000 * 60 * 60 * 28 }] },
  { id: 'seed-7', seed: true, text: 'Contoh: aku bilang ke teman sudah move on, tapi tiap dengar lagu tertentu masih langsung ingat dia. Move on-nya bertahap ternyata.', category: 'Cinta', color: '#F6DC8F', alias: 'Anonim', at: seedNow - 1000 * 60 * 60 * 44, reactions: { hati: 154, peluk: 88, tertawa: 9 }, reports: 0, comments: [] },
  { id: 'seed-8', seed: true, text: 'Contoh: tabungan pertamaku bukan buat gaya, tapi buat jaga-jaga kalau keluarga butuh. Rasanya bangga walau jumlahnya belum seberapa.', category: 'Keluarga', color: '#F3C3CE', alias: 'Pelan Tapi Pasti', at: seedNow - 1000 * 60 * 60 * 52, reactions: { hati: 267, peluk: 73, tertawa: 1 }, reports: 0, comments: [] },
]


export interface NewConfessionInput {
  deviceId?: string
  text: string
  category: Category
  color: string
  alias: string
  kampus?: string
}

export function totalReactions(item: Confession): number {
  return item.reactions.hati + item.reactions.peluk + item.reactions.tertawa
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
