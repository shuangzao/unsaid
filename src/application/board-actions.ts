import { REPORT_HIDE_THRESHOLD, type Confession, type ReactionKey } from '../domain/confession'
import { moderateByLocalRules } from '../domain/moderation-rules'

/** Use case reaksi: toggle satu reaksi per pengunjung. */
export function toggleReaction(items: Confession[], reacted: Record<string, ReactionKey[]>, id: string, key: ReactionKey) {
  const mine = reacted[id] || []
  const active = mine.includes(key)
  return {
    reacted: { ...reacted, [id]: active ? mine.filter((k) => k !== key) : [...mine, key] },
    items: items.map((item) => item.id === id
      ? { ...item, reactions: { ...item.reactions, [key]: Math.max(0, item.reactions[key] + (active ? -1 : 1)) } }
      : item),
  }
}

/** Use case komentar anonim: moderasi lokal dulu, baru tempel. */
export function addComment(items: Confession[], id: string, alias: string, text: string):
  | { ok: true; items: Confession[] }
  | { ok: false; reason: string } {
  const verdict = moderateByLocalRules(text)
  if (verdict.decision !== 'lolos') return { ok: false, reason: verdict.reason }
  return {
    ok: true,
    items: items.map((item) => item.id === id
      ? { ...item, comments: [...item.comments, { id: `k-${Date.now()}`, alias: alias.trim() || 'Anonim', text: text.trim(), at: Date.now() }] }
      : item),
  }
}

/** Use case laporan: kartu disembunyikan setelah ambang laporan. */
export function reportConfession(items: Confession[], reported: string[], id: string) {
  if (reported.includes(id)) return { items, reported, alreadyReported: true, hidden: false }
  const next = items.map((item) => item.id === id ? { ...item, reports: item.reports + 1 } : item)
  const target = next.find((item) => item.id === id)
  return {
    items: next,
    reported: [...reported, id],
    alreadyReported: false,
    hidden: !!target && target.reports >= REPORT_HIDE_THRESHOLD,
  }
}
