// Infrastructure (server-only): client moderasi AI NaraRouter/bynara.
// Token lama Dadan HANYA dari env server Vercel NARAROUTER_API_KEY.
// Jangan import file ini dari komponen client.
import { moderateByLocalRules, type ModerationResult } from '../domain/moderation-rules'
import type { ModerationPort } from '../application/ports'

const SYSTEM_PROMPT = `Kamu moderator papan pengakuan anonim berbahasa Indonesia.
Nilai teks pengakuan/komentar. Tolak bila ada: fitnah menyebut nama orang nyata,
doxing (alamat, nomor telepon, data pribadi), pelecehan/ujaran kebencian,
ancaman kekerasan, spam promosi/jualan/judi, konten seksual melibatkan anak,
atau ajakan menyakiti diri. Tahan (antrean tinjau manusia) bila meragukan,
ambigu, menyebut nama yang mungkin nyata, atau konteksnya tidak jelas.
Selain itu loloskan, termasuk curhat sedih, cinta, lucu, dan kritik umum tanpa nama.
Balas HANYA JSON valid: {"decision":"lolos|tahan|tolak","reason":"alasan singkat Bahasa Indonesia"}`

export class BynaraModerationClient implements ModerationPort {
  async moderate(text: string, category: string): Promise<ModerationResult> {
    const local = moderateByLocalRules(text)
    if (local.decision === 'tolak') return local
    const apiKey = process.env.NARAROUTER_API_KEY
    if (!apiKey) {
      return local.decision === 'tahan'
        ? local
        : { decision: 'lolos', reason: 'Lolos filter lokal; moderasi AI belum dikonfigurasi di server.', source: 'lokal' }
    }
    try {
      const res = await fetch('https://router.bynara.id/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: process.env.NARAROUTER_MODEL || 'mistral-medium-3-5',
          max_tokens: 512,
          reasoning_effort: 'none',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: `Kategori: ${category}\nTeks: ${text}` },
          ],
        }),
        signal: AbortSignal.timeout(15000),
      })
      if (!res.ok) {
        const errBody = (await res.text().catch(() => '')).slice(0, 500)
        console.error(`[moderasi-bynara] status=${res.status} model=${process.env.NARAROUTER_MODEL || 'mistral-medium-3-5'} body=${errBody}`)
        return { decision: 'tahan', reason: 'Moderasi AI gagal, masuk antrean tinjau.', source: 'lokal' }
      }
      const data = await res.json()
      const content = String(data?.choices?.[0]?.message?.content || '')
      const match = content.match(/\{[\s\S]*\}/)
      const parsed = match ? JSON.parse(match[0]) : null
      if (parsed && ['lolos', 'tahan', 'tolak'].includes(parsed.decision)) {
        return { decision: parsed.decision, reason: String(parsed.reason || '').slice(0, 200), source: 'ai' }
      }
      return { decision: 'tahan', reason: 'Hasil moderasi AI tidak jelas, masuk antrean tinjau.', source: 'lokal' }
    } catch {
      return { decision: 'tahan', reason: 'Moderasi AI gagal dihubungi, masuk antrean tinjau.', source: 'lokal' }
    }
  }
}
