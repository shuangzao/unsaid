'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useDebounce } from 'react-use'
import {
  isVisibleOnBoard, totalReactions, POST_COOLDOWN_MS,
  type Confession, type NewConfessionInput, type ReactionKey,
} from '../../domain/confession'
import { addComment, reportConfession, toggleReaction } from '../../application/board-actions'
import { submitConfession } from '../../application/submit-confession'
import { HttpModerationClient } from '../../infrastructure/http-moderation-client'
import { localBoardRepository } from '../../infrastructure/local-board-repository'
import { useUiStore } from '../store'

const moderation = new HttpModerationClient()

/** Repository lokal sebagai port untuk use case kirim saat Neon belum terhubung. */
function localRepository(onPublished: (item: Confession) => void) {
  return {
    listApproved: async () => localBoardRepository.loadItems(),
    create: async (input: NewConfessionInput, status: 'lolos' | 'tahan', reason: string) => {
      const item: Confession = {
        id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        ...input, at: Date.now(), reports: 0,
        reactions: { hati: 0, peluk: 0, tertawa: 0 }, comments: [],
      }
      if (status === 'tahan') localBoardRepository.enqueueHeld({ ...input, at: item.at, reason })
      else onPublished(item)
      return item
    },
  }
}

export function useBoard() {
  const ui = useUiStore()
  const queryClient = useQueryClient()
  const [items, setItems] = useState<Confession[]>([])
  const [reacted, setReacted] = useState<Record<string, ReactionKey[]>>({})
  const [reported, setReported] = useState<string[]>([])
  const [debouncedQuery, setDebouncedQuery] = useState('')
  useDebounce(() => setDebouncedQuery(ui.query), 250, [ui.query])

  // TanStack Query: papan dari server (Neon lewat /api/posts), cache + refetch.
  const serverBoard = useQuery({
    queryKey: ['unsaid-board'],
    queryFn: async () => {
      const res = await fetch('/api/posts')
      if (!res.ok) throw new Error('board unavailable')
      return (await res.json()) as { configured: boolean; posts: Confession[] }
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  })

  useEffect(() => {
    setReacted(localBoardRepository.loadReacted() as Record<string, ReactionKey[]>)
    setReported(localBoardRepository.loadReported())
  }, [])

  useEffect(() => {
    if (serverBoard.data?.configured && serverBoard.data.posts.length > 0) {
      setItems(serverBoard.data.posts)
    } else if (serverBoard.isFetched) {
      setItems((prev) => (prev.length > 0 ? prev : localBoardRepository.loadItems()))
    }
  }, [serverBoard.data, serverBoard.isFetched])

  useEffect(() => {
    if (items.length > 0 && !serverBoard.data?.configured) localBoardRepository.saveItems(items)
  }, [items, serverBoard.data?.configured])

  useEffect(() => {
    if (!ui.toast) return
    const timer = setTimeout(() => ui.showToast(''), 3400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.toast])

  const visible = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase()
    const list = items.filter((item) =>
      isVisibleOnBoard(item) &&
      (ui.filter === 'Semua' || item.category === ui.filter) &&
      (!ui.kampusFilter || item.kampus === ui.kampusFilter) &&
      (!q || item.text.toLowerCase().includes(q) || item.alias.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)),
    )
    return [...list].sort((a, b) => ui.sort === 'terbaru' ? b.at - a.at : totalReactions(b) - totalReactions(a))
  }, [items, debouncedQuery, ui.filter, ui.sort, ui.kampusFilter])

  const submitMutation = useMutation({
    mutationFn: async (input: NewConfessionInput) => {
      if (Date.now() - localBoardRepository.lastPostAt() < POST_COOLDOWN_MS) {
        return { kind: 'rejected' as const, reason: 'Jeda dulu 30 detik sebelum menempel pengakuan berikutnya, biar papan tidak spam.' }
      }
      // Jalur production: route handler (moderasi Bynara + Neon).
      try {
        const res = await fetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        })
        const data = await res.json()
        if (data.kind === 'published' || data.kind === 'held' || data.kind === 'rejected') return data
        if (data.kind !== 'unconfigured') throw new Error('unexpected response')
      } catch { /* fallback lokal di bawah */ }
      return submitConfession(input, {
        moderation,
        repository: localRepository((item) => setItems((prev) => [item, ...prev])),
      })
    },
    onSuccess: (outcome) => {
      if (outcome.kind === 'rejected') return
      localBoardRepository.markPosted()
      ui.setComposerOpen(false)
      ui.setFilter('Semua')
      ui.setSort('terbaru')
      ui.setQuery('')
      if (outcome.kind === 'published' && outcome.confession) {
        setItems((prev) => prev.some((i) => i.id === outcome.confession.id) ? prev : [outcome.confession, ...prev])
        ui.showToast('Pengakuanmu sudah ditempel di papan.')
      } else {
        ui.showToast('Pengakuanmu masuk antrean moderasi, belum tampil di papan.')
      }
      queryClient.invalidateQueries({ queryKey: ['unsaid-board'] })
    },
  })

  return {
    ui,
    items,
    visible: visible.slice(0, ui.visibleCount),
    hasMore: visible.length > ui.visibleCount,
    totalVisible: visible.filter(isVisibleOnBoard).length,
    totalReactions: items.reduce((sum, item) => sum + totalReactions(item), 0),
    reacted,
    submitting: submitMutation.isPending,
    submit: submitMutation.mutateAsync,
    react: (id: string, key: ReactionKey) => {
      const next = toggleReaction(items, reacted, id, key)
      setItems(next.items)
      setReacted(next.reacted)
      localBoardRepository.saveReacted(next.reacted)
    },
    comment: (id: string, alias: string, text: string) => {
      const result = addComment(items, id, alias, text)
      if (!result.ok) { ui.showToast(`Komentar tidak lolos moderasi: ${result.reason}`); return false }
      setItems(result.items)
      return true
    },
    report: (id: string) => {
      const result = reportConfession(items, reported, id)
      if (result.alreadyReported) { ui.showToast('Kamu sudah melaporkan kartu ini.'); return }
      setItems(result.items)
      setReported(result.reported)
      localBoardRepository.saveReported(result.reported)
      ui.showToast(result.hidden ? 'Kartu disembunyikan setelah 3 laporan.' : 'Laporan diterima. Kartu disembunyikan setelah 3 laporan.')
    },
    serverConfigured: !!serverBoard.data?.configured,
  }
}
