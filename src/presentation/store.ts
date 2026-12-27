import { create } from 'zustand'
import type { Category } from '../domain/confession'

export type BoardFilter = 'Semua' | Category
export type BoardSort = 'terbaru' | 'reaksi'

interface UiState {
  query: string
  filter: BoardFilter
  sort: BoardSort
  composerOpen: boolean
  toast: string
  visibleCount: number
  kampusFilter: string
  setQuery: (value: string) => void
  setFilter: (value: BoardFilter) => void
  setSort: (value: BoardSort) => void
  setComposerOpen: (value: boolean) => void
  showToast: (value: string) => void
  showMore: () => void
  resetVisible: () => void
  setKampusFilter: (value: string) => void
}

/** State UI ringan (Zustand): pencarian, filter, urutan, composer, toast. */
export const useUiStore = create<UiState>((set) => ({
  query: '',
  filter: 'Semua',
  sort: 'terbaru',
  composerOpen: false,
  toast: '',
  visibleCount: 12,
  kampusFilter: '',
  setQuery: (query) => set({ query, visibleCount: 12 }),
  setFilter: (filter) => set({ filter, visibleCount: 12 }),
  setSort: (sort) => set({ sort, visibleCount: 12 }),
  setComposerOpen: (composerOpen) => set({ composerOpen }),
  showToast: (toast) => set({ toast }),
  showMore: () => set((state) => ({ visibleCount: state.visibleCount + 12 })),
  resetVisible: () => set({ visibleCount: 12 }),
  setKampusFilter: (kampusFilter) => set({ kampusFilter, visibleCount: 12 }),
}))
