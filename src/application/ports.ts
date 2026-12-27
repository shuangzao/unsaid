import type { Confession, NewConfessionInput } from '@/src/domain/confession'
import type { ModerationFields, ModerationResult } from '@/src/domain/moderation-rules'

/** Port moderasi: diimplementasikan Bynara (server) atau HTTP client (browser). */
export interface ModerationPort {
  moderate(fields: ModerationFields): Promise<ModerationResult>
}

/** Port penyimpanan pengakuan: Supabase (server) atau localStorage (perangkat). */
export interface ConfessionRepository {
  listApproved(): Promise<Confession[]>
  create(input: NewConfessionInput, status: 'lolos' | 'tahan', reason: string, ai?: { score?: number; label?: string }): Promise<Confession>
}
