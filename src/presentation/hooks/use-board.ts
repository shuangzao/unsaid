'use client'

import { useEffect, useMemo, useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDebounce } from 'react-use'
import {
  isVisibleOnBoard, totalReactions, POST_COOLDOWN_MS,
  type Confession, type NewConfessionInput, type ReactionKey,
} from '@/src/domain/confession'
import { addComment, reportConfession, toggleReaction } from '@/src/application/board-actions'
import { submitConfession } from '@/src/application/submit-confession'
import { HttpModerationClient } from '@/src/infrastructure/http-moderation-client'
import { localBoardRepository } from '@/src/infrastructure/local-board-repository'
import { useUiStore } from '@/src/presentation/store'
import { deviceId } from '@/src/infrastructure/device-identity'

const moderation = new HttpModerationClient()

/** Repository lokal sebagai port untuk use case kirim saat Neon belum terhubung. */
function localRepository(onPublished: (item: Confession) => void) {
  return {
    listApproved: async () => localBoardRepository.loadItems(),
    create: async (input: NewConfessionInput, status: 'lolos' | 'tahan', reason: string) => {
      const item: Confession = {
        id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        ...input, at: Date.now(), reports: 0,
        reactions: { hati: 0, api: 0, tertawa: 0 }, comments: [],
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
  const [myDeviceId, setMyDeviceId] = useState('')
  useEffect(() => { deviceId().then((id) => { setMyDeviceId(id); fetch('/api/device', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: id }) }).catch(() => {}) }) }, [])
  useDebounce(() => setDebouncedQuery(ui.query), 250, [ui.query])

  // TanStack Query: papan dari server (Neon lewat /api/posts), cache + refetch.
  const serverBoard = useInfiniteQuery({
    queryKey: ['unsaid-board', debouncedQuery, ui.filter, ui.campusFilter, ui.range, ui.sort],
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '30', sort: ui.sort })
      if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim())
      if (ui.filter !== 'Semua') params.set('category', ui.filter)
      if (ui.campusFilter) params.set('campus', ui.campusFilter)
      if (ui.range) params.set('range', ui.range)
      if (pageParam) params.set('cursor', pageParam as string)
      const res = await fetch(`/api/posts?${params}`)
      if (!res.ok) throw new Error('board unavailable')
      return (await res.json()) as { configured: boolean; posts: Confession[]; nextCursor: string | null }
    },
    initialPageParam: '',
    getNextPageParam: (last) => last.nextCursor || undefined,
    staleTime: 30_000,
    retry: 1,
    placeholderData: keepPreviousData,
  })

  useEffect(() => {
    const stored = localBoardRepository.loadReacted() as Record<string, ReactionKey[]>
    // Aturan lama bisa menyimpan banyak reaksi; sisakan satu per pengakuan.
    setReacted(Object.fromEntries(Object.entries(stored).map(([id, keys]) => [id, keys.slice(0, 1)])))
    setReported(localBoardRepository.loadReported())
  }, [])

  const serverConfigured = !!serverBoard.data?.pages[0]?.configured
  const serverPosts = useMemo(() => serverBoard.data?.pages.flatMap((pg) => pg.posts) || [], [serverBoard.data])
  useEffect(() => {
    if (serverConfigured) setItems(serverPosts)
    else if (serverBoard.isFetched) setItems((prev) => (prev.length > 0 ? prev : localBoardRepository.loadItems()))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverConfigured, serverPosts, serverBoard.isFetched])

  useEffect(() => {
    if (items.length > 0 && !serverConfigured) localBoardRepository.saveItems(items)
  }, [items, serverConfigured])

  useEffect(() => {
    if (!ui.toast) return
    const timer = setTimeout(() => ui.showToast(''), 3400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui.toast])

  const visible = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase()
    const list = items.filter((item) =>
      isVisibleOnBoard(item) && (serverConfigured || (
      (ui.filter === 'Semua' || item.category === ui.filter) &&
      (!ui.campusFilter || item.campus === ui.campusFilter) &&
      (!q || item.text.toLowerCase().includes(q) || item.alias.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)))),
    )
    return serverConfigured ? list : [...list].sort((a, b) => ui.sort === 'terbaru' ? b.at - a.at : totalReactions(b) - totalReactions(a))
  }, [items, debouncedQuery, ui.filter, ui.sort, ui.campusFilter, serverConfigured])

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
          body: JSON.stringify({ ...input, deviceId: myDeviceId || await deviceId() }),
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
    hasMore: visible.length > ui.visibleCount || !!serverBoard.hasNextPage,
    loadMore: () => { ui.showMore(); if (serverBoard.hasNextPage && !serverBoard.isFetchingNextPage) serverBoard.fetchNextPage() },
    totalVisible: visible.filter(isVisibleOnBoard).length,
    totalReactions: items.reduce((sum, item) => sum + totalReactions(item), 0),
    reacted,
    submitting: submitMutation.isPending,
    submit: submitMutation.mutateAsync,
    react: async (id: string, key: ReactionKey): Promise<boolean> => {
      const prevItems = items
      const prevReacted = reacted
      const next = toggleReaction(items, reacted, id, key)
      setItems(next.items)
      setReacted(next.reacted)
      localBoardRepository.saveReacted(next.reacted)
      if (!/^[0-9a-f-]{36}$/.test(id)) return true
      try {
        const d = await deviceId()
        const res = await fetch(`/api/posts/${id}/reactions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: d, reaction: key }) })
        if (!res.ok) throw new Error('reaction failed')
        return true
      } catch {
        setItems(prevItems)
        setReacted(prevReacted)
        localBoardRepository.saveReacted(prevReacted)
        ui.showToast('Reaksi gagal disimpan. Coba lagi.')
        return false
      }
    },
    comment: async (id: string, alias: string, text: string, parentId?: string): Promise<boolean> => {
      if (/^[0-9a-f-]{36}$/.test(id)) {
        try {
          const d = await deviceId()
          const res = await fetch(`/api/posts/${id}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: d, alias, text, parentId }) })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) {
            ui.showToast(data.reason ? `Komentar tidak lolos moderasi: ${data.reason}` : 'Komentar gagal terkirim. Coba lagi.')
            return false
          }
          const result = addComment(items, id, alias, text, parentId)
          if (result.ok) setItems(result.items)
          queryClient.invalidateQueries({ queryKey: ['unsaid-board'] })
          ui.showToast('Komentar terkirim.')
          return true
        } catch {
          ui.showToast('Komentar gagal terkirim. Coba lagi.')
          return false
        }
      }
      const result = addComment(items, id, alias, text, parentId)
      if (!result.ok) { ui.showToast(`Komentar tidak lolos moderasi: ${result.reason}`); return false }
      setItems(result.items)
      ui.showToast('Komentar terkirim.')
      return true
    },
    likeComment: async (commentId: string): Promise<boolean> => {
      if (!/^[0-9a-f-]{36}$/.test(commentId)) return true
      try {
        const d = await deviceId()
        const res = await fetch(`/api/comments/${commentId}/reactions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: d }) })
        if (!res.ok) throw new Error('like failed')
        return true
      } catch {
        ui.showToast('Hati komentar gagal disimpan. Coba lagi.')
        return false
      }
    },
    report: async (id: string): Promise<boolean> => {
      const result = reportConfession(items, reported, id)
      if (result.alreadyReported) { ui.showToast('Kamu sudah melaporkan kartu ini.'); return false }
      if (/^[0-9a-f-]{36}$/.test(id)) {
        try {
          const d = await deviceId()
          const res = await fetch(`/api/posts/${id}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId: d }) })
          if (!res.ok) throw new Error('report failed')
        } catch {
          ui.showToast('Laporan gagal terkirim. Coba lagi.')
          return false
        }
      }
      setItems(result.items)
      setReported(result.reported)
      localBoardRepository.saveReported(result.reported)
      ui.showToast(result.hidden ? 'Kartu disembunyikan setelah 3 laporan.' : 'Laporan diterima. Kartu disembunyikan setelah 3 laporan.')
      return true
    },
    serverConfigured,
    error: serverBoard.isError,
    refetch: () => serverBoard.refetch(),
    loading: serverBoard.isPending,
    fetching: serverBoard.isFetching,
    fetchingMore: serverBoard.isFetchingNextPage,
    myDeviceId,
  }
}
