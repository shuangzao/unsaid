import type { Confession, NewConfessionInput } from '../domain/confession'
import type { ModerationResult } from '../domain/moderation-rules'

/** Port moderasi: diimplementasikan Bynara (server) atau HTTP client (browser). */
export interface ModerationPort {
  moderate(text: string, category: string): Promise<ModerationResult>
}

/** Port penyimpanan pengakuan: Supabase (server) atau localStorage (perangkat). */
export interface ConfessionRepository {
  listApproved(): Promise<Confession[]>
  create(input: NewConfessionInput, status: 'lolos' | 'tahan', reason: string): Promise<Confession>
}
