import {
  MAX_CONFESSION_LENGTH, MIN_CONFESSION_LENGTH,
  type Confession, type NewConfessionInput,
} from '../domain/confession'
import { moderateByLocalRules } from '../domain/moderation-rules'
import type { ConfessionRepository, ModerationPort } from './ports'

export type SubmitOutcome =
  | { kind: 'published'; confession: Confession }
  | { kind: 'held'; reason: string }
  | { kind: 'rejected'; reason: string }

/** Use case kirim pengakuan: validasi -> moderasi -> simpan. Tanpa UI/HTTP. */
export async function submitConfession(
  input: NewConfessionInput,
  deps: { moderation: ModerationPort; repository: ConfessionRepository },
): Promise<SubmitOutcome> {
  const text = input.text.trim()
  if (text.length < MIN_CONFESSION_LENGTH) return { kind: 'rejected', reason: `Pengakuan minimal ${MIN_CONFESSION_LENGTH} karakter.` }
  if (text.length > MAX_CONFESSION_LENGTH) return { kind: 'rejected', reason: `Maksimal ${MAX_CONFESSION_LENGTH} karakter.` }
  if (moderateByLocalRules(input.alias).decision === 'tolak') return { kind: 'rejected', reason: 'Nama samaran tidak lolos moderasi.' }

  const verdict = await deps.moderation.moderate(text, input.category)
  if (verdict.decision === 'tolak') return { kind: 'rejected', reason: verdict.reason }

  const confession = await deps.repository.create(
    { ...input, text, alias: input.alias.trim().slice(0, 24) || 'Anonim' },
    verdict.decision,
    verdict.reason,
  )
  return verdict.decision === 'tahan'
    ? { kind: 'held', reason: verdict.reason }
    : { kind: 'published', confession }
}
