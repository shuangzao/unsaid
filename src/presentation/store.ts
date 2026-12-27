import { create } from 'zustand'
import type { Category } from '@/src/domain/confession'

export type BoardFilter = 'Semua' | Category
export type BoardSort = 'terbaru' | 'reaksi' | 'terpanas'
export type BoardRange = '' | 'hari' | 'minggu'

interface UiState {
  query: string
  filter: BoardFilter
  sort: BoardSort
  composerOpen: boolean
  toast: string
  visibleCount: number
  campusFilter: string
  range: BoardRange
  setRange: (value: BoardRange) => void
  setQuery: (value: string) => void
  setFilter: (value: BoardFilter) => void
  setSort: (value: BoardSort) => void
  setComposerOpen: (value: boolean) => void
  showToast: (value: string) => void
  showMore: () => void
  resetVisible: () => void
  setCampusFilter: (value: string) => void
}

/** State UI ringan (Zustand): pencarian, filter, urutan, composer, toast. */
export const useUiStore = create<UiState>((set) => ({
  query: '',
  filter: 'Semua',
  sort: 'terbaru',
  composerOpen: false,
  toast: '',
  visibleCount: 12,
  campusFilter: '',
  range: '',
  setRange: (range) => set({ range, visibleCount: 12 }),
  setQuery: (query) => set({ query, visibleCount: 12 }),
  setFilter: (filter) => set({ filter, visibleCount: 12 }),
  setSort: (sort) => set({ sort, visibleCount: 12 }),
  setComposerOpen: (composerOpen) => set({ composerOpen }),
  showToast: (toast) => set({ toast }),
  showMore: () => set((state) => ({ visibleCount: state.visibleCount + 12 })),
  resetVisible: () => set({ visibleCount: 12 }),
  setCampusFilter: (campusFilter) => set({ campusFilter, visibleCount: 12 }),
}))
