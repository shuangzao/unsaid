// Infrastructure (browser): penyimpanan papan di localStorage perangkat.
// Dipakai selama Supabase belum terhubung; seed berlabel Contoh dari domain.
import { SEED_CONFESSIONS, type Confession } from '@/src/domain/confession'

const KEYS = {
  items: 'unsaid-v1',
  reacted: 'unsaid-reacted-v1',
  reported: 'unsaid-reported-v1',
  queue: 'unsaid-antrean-v1',
  lastPost: 'unsaid-last-post',
} as const

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch { return fallback }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* penyimpanan penuh */ }
}

export const localBoardRepository = {
  loadItems: (): Confession[] => read(KEYS.items, SEED_CONFESSIONS),
  saveItems: (items: Confession[]) => write(KEYS.items, items),
  loadReacted: () => read<Record<string, string[]>>(KEYS.reacted, {}),
  saveReacted: (value: unknown) => write(KEYS.reacted, value),
  loadReported: () => read<string[]>(KEYS.reported, []),
  saveReported: (value: string[]) => write(KEYS.reported, value),
  enqueueHeld: (entry: unknown) => write(KEYS.queue, [entry, ...read<unknown[]>(KEYS.queue, [])]),
  lastPostAt: () => Number(localStorage.getItem(KEYS.lastPost) || 0),
  markPosted: () => localStorage.setItem(KEYS.lastPost, String(Date.now())),
}
