// Infrastructure (browser): moderasi lewat Route Handler server /api/moderate.
// Browser tidak pernah memegang token Bynara.
import { moderateByLocalRules, type ModerationResult } from '../domain/moderation-rules'
import type { ModerationPort } from '../application/ports'

export class HttpModerationClient implements ModerationPort {
  async moderate(text: string, category: string): Promise<ModerationResult> {
    const local = moderateByLocalRules(text)
    if (local.decision === 'tolak') return local
    try {
      const res = await fetch(process.env.NEXT_PUBLIC_MODERATION_URL || '/api/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, category }),
        signal: AbortSignal.timeout(12000),
      })
      if (!res.ok) throw new Error('moderation endpoint unavailable')
      const data = await res.json()
      if (['lolos', 'tahan', 'tolak'].includes(data.decision)) {
        return { decision: data.decision, reason: String(data.reason || '').slice(0, 200), source: data.source === 'ai' ? 'ai' : 'lokal' }
      }
      throw new Error('invalid moderation response')
    } catch {
      // Server tidak terjangkau (mis. pratinjau statis): fallback lokal + antrean.
      return local
    }
  }
}
