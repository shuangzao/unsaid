// Third-party hashtag suggestions, lawful routes only.
//
// There is no official, free third-party API that returns Instagram's own
// hashtag autocomplete. Services that claim to do that (SocialScrape,
// HikerAPI, Apify actors, RapidAPI Instagram scrapers, etc.) scrape
// Instagram's private search, which we do not use.
//
// What is used here instead, each labelled honestly in the UI:
// 1. A curated Indonesian menfess/confession hashtag lexicon (our own data).
// 2. Datamuse (api.datamuse.com/sug) - free, no key until 2027-01-01,
//    100k requests/day, English word autocomplete. NOT Instagram data.
// 3. RiteKit hashtag suggestions - only when RITEKIT_CLIENT_ID is set.
//    Free tier is 100 credits/month, then $99/month; RiteKit states its
//    hashtag data is Twitter-based and it cannot provide Instagram data.
//    Gated and cached so the tiny free quota is not burned by autocomplete.

export type HashtagSuggestion = { value: string; label: string; detail: string }

const CURATED = [
  'unsaid', 'menfess', 'pengakuananonim', 'curhat', 'curhatanhati', 'galau',
  'galauquotes', 'cinta', 'cintasejati', 'patahhati', 'moveon', 'rindu',
  'kangen', 'sayang', 'pacar', 'mantan', 'jomblo', 'friendzone', 'ldr',
  'kampus', 'mahasiswa', 'mahasiswi', 'kuliah', 'skripsi', 'dosen', 'ujian',
  'tugas', 'organisasi', 'ospek', 'wisuda', 'sekolah', 'siswa', 'guru',
  'kerja', 'kantor', 'atasan', 'resign', 'gaji', 'lembur', 'keluarga',
  'orangtua', 'ibu', 'ayah', 'anakrantau', 'rantau', 'homesick', 'rahasia',
  'jujur', 'cerita', 'kisah', 'pengalaman', 'penyesalan', 'maaf', 'terima',
  'terimakasih', 'semangat', 'motivasi', 'quotes', 'katabijak', 'sabar',
  'ikhlas', 'bersyukur', 'bahagia', 'sedih', 'kecewa', 'marah', 'takut',
  'cemas', 'overthinking', 'insomnia', 'lelah', 'capek', 'burnout', 'healing',
  'selflove', 'mentalhealth', 'kesehatanmental', 'lucu', 'ngakak', 'meme',
  'receh', 'random', 'fyp', 'viral', 'indonesia', 'jakarta', 'bandung',
  'surabaya', 'yogyakarta', 'semarang', 'medan', 'makassar', 'sumedang',
  'sunda', 'jawa', 'bucin', 'salting', 'gamon', 'sakit', 'trauma', 'toxic',
  'redflag', 'greenflag', 'situationship', 'hts', 'pdkt', 'gebetan', 'crush',
  'bestie', 'sahabat', 'teman', 'persahabatan', 'pengkhianatan', 'bohong',
  'selingkuh', 'setia', 'percaya', 'janji', 'harapan', 'mimpi', 'cita',
  'masa', 'masadepan', 'hidup', 'perjuangan', 'bangkit', 'kuat',
]

export function curatedHashtagSuggestions(q: string): HashtagSuggestion[] {
  const clean = q.replace(/^#/, '').trim().toLowerCase()
  if (!clean) return CURATED.slice(0, 8).map((t) => ({ value: t, label: `#${t}`, detail: 'populer di Unsaid' }))
  const starts = CURATED.filter((t) => t.startsWith(clean))
  const contains = CURATED.filter((t) => !t.startsWith(clean) && t.includes(clean))
  return [...starts, ...contains].slice(0, 8).map((t) => ({ value: t, label: `#${t}`, detail: 'saran Unsaid' }))
}

const cache = new Map<string, { at: number; items: HashtagSuggestion[] }>()
const TTL = 60 * 60 * 1000

async function cached(key: string, load: () => Promise<HashtagSuggestion[]>): Promise<HashtagSuggestion[]> {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.items
  const items = await load().catch(() => [] as HashtagSuggestion[])
  cache.set(key, { at: Date.now(), items })
  return items
}

export async function datamuseHashtagSuggestions(q: string): Promise<HashtagSuggestion[]> {
  const clean = q.replace(/^#/, '').trim().toLowerCase()
  if (!/^[a-z]{3,30}$/.test(clean)) return []
  return cached(`datamuse:${clean}`, async () => {
    const res = await fetch(`https://api.datamuse.com/sug?s=${encodeURIComponent(clean)}&max=8`, {
      signal: AbortSignal.timeout(2500),
    })
    if (!res.ok) return []
    const data: any = await res.json().catch(() => [])
    if (!Array.isArray(data)) return []
    return data
      .map((d) => String(d?.word || '').toLowerCase().replace(/[^a-z0-9_]/g, ''))
      .filter((w) => /^[a-z][a-z0-9_]{2,29}$/.test(w) && w.startsWith(clean))
      .slice(0, 5)
      .map((w) => ({ value: w, label: `#${w}`, detail: 'Datamuse' }))
  })
}

// Untested without a RiteKit client id; response parsing is defensive.
// Only enable with RITEKIT_CLIENT_ID after signing up at ritekit.com.
// Free quota is 100 credits/month, so results are cached for an hour and
// this is only called when local+curated suggestions are thin.
export async function ritekitHashtagSuggestions(q: string): Promise<HashtagSuggestion[]> {
  const clientId = (process.env.RITEKIT_CLIENT_ID || '').trim()
  const clean = q.replace(/^#/, '').trim().toLowerCase()
  if (!clientId || !/^[a-z0-9_]{3,50}$/.test(clean)) return []
  return cached(`ritekit:${clean}`, async () => {
    const url = `https://api.ritekit.com/v1/stats/hashtag-suggestions?text=${encodeURIComponent(clean)}&client_id=${encodeURIComponent(clientId)}`
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) })
    if (!res.ok) return []
    const data: any = await res.json().catch(() => null)
    const rows: any[] = Array.isArray(data) ? data : data?.result || data?.data || data?.hashtags || []
    return rows
      .map((r) => String(r?.hashtag || r?.tag || r?.name || r || '').replace(/^#/, '').toLowerCase())
      .filter((w) => /^[a-z0-9_]{2,50}$/.test(w))
      .slice(0, 5)
      .map((w) => ({ value: w, label: `#${w}`, detail: 'RiteKit' }))
  })
}
