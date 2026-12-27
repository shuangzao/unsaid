// Infrastructure (browser): moderasi lewat Route Handler server /api/moderate.
// Browser tidak pernah memegang token Bynara.
import { moderateFieldsLocally, type ModerationFields, type ModerationResult } from '@/src/domain/moderation-rules'
import type { ModerationPort } from '@/src/application/ports'

export class HttpModerationClient implements ModerationPort {
  async moderate(fields: ModerationFields): Promise<ModerationResult> {
    const local = moderateFieldsLocally(fields)
    if (local.decision === 'tolak') return local
    try {
      const res = await fetch(process.env.NEXT_PUBLIC_MODERATION_URL || '/api/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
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
