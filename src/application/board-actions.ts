import { REPORT_HIDE_THRESHOLD, type Confession, type ReactionKey } from '@/src/domain/confession'
import { moderateByLocalRules } from '@/src/domain/moderation-rules'

/** Use case reaksi: satu pengunjung hanya satu reaksi per pengakuan.
 * Memilih reaksi lain mengganti yang lama; memilih yang sama membatalkan. */
export function toggleReaction(items: Confession[], reacted: Record<string, ReactionKey[]>, id: string, key: ReactionKey) {
  const previous = (reacted[id] || [])[0]
  const cancelling = previous === key
  return {
    reacted: { ...reacted, [id]: cancelling ? [] : [key] },
    items: items.map((item) => {
      if (item.id !== id) return item
      const reactions = { ...item.reactions }
      if (previous) reactions[previous] = Math.max(0, reactions[previous] - 1)
      if (!cancelling) reactions[key] = reactions[key] + 1
      return { ...item, reactions }
    }),
  }
}

/** Use case komentar anonim: moderasi lokal dulu, baru tempel. */
export function addComment(items: Confession[], id: string, alias: string, text: string, parentId?: string):
  | { ok: true; items: Confession[] }
  | { ok: false; reason: string } {
  const verdict = moderateByLocalRules(text)
  if (verdict.decision !== 'lolos') return { ok: false, reason: verdict.reason }
  return {
    ok: true,
    items: items.map((item) => item.id === id
      ? { ...item, comments: [...item.comments, { id: `k-${Date.now()}`, alias: alias.trim() || 'Anonim', text: text.trim(), at: Date.now(), parentId, likes: 0 }] }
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
