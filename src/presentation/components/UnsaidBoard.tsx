'use client'

import { useEffect, useRef, useState } from 'react'
import styled from '@emotion/styled'
import {
  Button, Dialog, Heading, Modal, ModalOverlay,
  ToggleButton, ToggleButtonGroup,
} from 'react-aria-components'
import {
  Bell, ChevronDown, Clock3, Flag, GraduationCap, HandHeart, Heart, Home, Laugh,
  MessageCircle, PenLine, ScrollText, Search, Send, Share2, Shuffle, Trash2, TrendingUp, UserRound, X,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { formatDistanceToNow } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { useCopyToClipboard, useIntersection, useLocalStorage } from 'react-use'
import {
  CATEGORIES, CARD_COLORS, MAX_CONFESSION_LENGTH,
  type Category, type Confession, type ReactionKey,
} from '../../domain/confession'
import { enableNotifications, firebaseConfigured } from '../../infrastructure/firebase-notifications'
import { claimWithCode } from '../../infrastructure/device-identity'
import { useBoard } from '../hooks/use-board'
import { renderShareImage, type ShareFormat } from '../share-image'
import {
  token, PrimaryButton, GhostButton, QuietButton, IconButton, Chip,
  Field, FieldLabel, TextInput, TextAreaInput, SearchBox, FilterSelect,
} from '../ui'

const REACTIONS: { key: ReactionKey; label: string; Icon: typeof Heart }[] = [
  { key: 'hati', label: 'Hati', Icon: Heart },
  { key: 'peluk', label: 'Peluk', Icon: HandHeart },
  { key: 'tertawa', label: 'Tertawa', Icon: Laugh },
]

/* ---------- Emotion layout ---------- */
const App = styled.div`min-height: 100dvh; background: ${token.paper}; color: ${token.ink};`
const Wrap = styled.div`max-width: 1040px; margin: 0 auto; padding: 0 20px;`
const TopBar = styled.header`
  border-bottom: 1px solid ${token.line};
  > div { display: flex; align-items: center; justify-content: space-between; padding-top: 16px; padding-bottom: 16px; }
`
const Brand = styled.span`font-family: var(--font-display), Georgia, serif; font-size: 22px; font-weight: 700; letter-spacing: -.01em;`
const Hero = styled.section`padding: 56px 0 44px; border-bottom: 1px solid ${token.line};`
const Eyebrow = styled.p`margin: 0 0 14px; font-size: 12px; font-weight: 800; letter-spacing: .18em; color: ${token.accent};`
const H1 = styled.h1`
  font-family: var(--font-display), Georgia, serif; font-weight: 600; letter-spacing: -.015em;
  font-size: clamp(38px, 9vw, 62px); line-height: 1.08; margin: 0 0 18px; max-width: 640px;
`
const Lead = styled.p`margin: 0 0 28px; font-size: 16.5px; line-height: 1.7; color: ${token.inkSoft}; max-width: 540px;`
const Row = styled.div`display: flex; flex-wrap: wrap; gap: 12px; align-items: center;`
const Stats = styled.p`margin: 28px 0 0; font-size: 13.5px; color: ${token.inkFaint};
  strong { color: ${token.ink}; } span + span::before { content: ' · '; }`
const Main = styled.main`padding: 40px 0 150px;`
const H2 = styled.h2`font-family: var(--font-display), Georgia, serif; font-weight: 600; font-size: 32px; margin: 0 0 6px;`
const Sub = styled.p`margin: 0 0 26px; color: ${token.inkSoft}; font-size: 14.5px; line-height: 1.65; max-width: 620px;`
const Toolbar = styled.div`display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px;
  @media (min-width: 720px) { flex-direction: row; align-items: center; }`
const FilterBar = styled.div`
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 24px;
  padding: 16px; background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 14px;
  @media (min-width: 720px) { grid-template-columns: 1.2fr 1fr 1fr auto; align-items: end; }
  > :last-child { grid-column: span 2; }
  @media (min-width: 720px) { > :last-child { grid-column: auto; } }
`
const Segmented = styled(ToggleButtonGroup)`
  display: flex; border: 1px solid ${token.lineStrong}; border-radius: 10px; padding: 3px; background: ${token.surface};
  button {
    flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    border: 0; background: transparent; border-radius: 7px; padding: 8px 13px; min-height: 38px;
    font: inherit; font-weight: 600; font-size: 13.5px; color: ${token.inkSoft}; cursor: pointer; white-space: nowrap;
  }
  button[data-selected] { background: ${token.ink}; color: ${token.paper}; }
  button[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 1px; }
`
const ChipRow = styled(ToggleButtonGroup)`display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px;`
const Masonry = styled.div`columns: 1; column-gap: 20px; margin-top: 10px;
  @media (min-width: 620px) { columns: 2; } @media (min-width: 980px) { columns: 3; }`
const Card = styled.article`
  break-inside: avoid; margin: 0 0 20px; background: ${token.surface};
  border: 1px solid ${token.line}; border-top: 4px solid var(--card-color, ${token.lineStrong});
  border-radius: 14px; padding: 20px 20px 14px;
`
const CardMeta = styled.div`display: flex; align-items: baseline; gap: 10px; margin-bottom: 12px;`
const CategoryLabel = styled.span`font-size: 11px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: ${token.accent};`
const SeedLabel = styled.span`font-size: 11px; font-weight: 700; color: ${token.inkFaint}; border: 1px dashed ${token.lineStrong}; padding: 2px 8px; border-radius: 999px;`
const TimeLabel = styled.span`margin-left: auto; font-size: 12px; color: ${token.inkFaint}; white-space: nowrap;`
const CardText = styled.p`margin: 0 0 12px; font-size: 16.5px; line-height: 1.68; overflow-wrap: anywhere; cursor: pointer;`
const Alias = styled.p`margin: 0 0 14px; font-size: 13px; font-weight: 600; color: ${token.inkSoft};`
const CardActions = styled.div`display: flex; align-items: center; gap: 2px; border-top: 1px solid ${token.line}; padding-top: 8px;`
const ReactionButton = styled(ToggleButton)`
  display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; cursor: pointer;
  border-radius: 8px; padding: 8px 7px; min-height: 38px; font: inherit; font-weight: 600; font-size: 13.5px; color: ${token.inkSoft};
  &[data-hovered] { background: rgba(46,33,24,.05); color: ${token.ink}; }
  &[data-selected] { color: ${token.accent}; }
  &[data-selected] svg { fill: ${token.accentSoft}; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 1px; }
`
const TokenChip = styled(Button)`
  border: 0; background: ${token.accentSoft}; color: ${token.accentDark}; font: inherit; font-weight: 700;
  border-radius: 6px; padding: 0 6px; cursor: pointer;
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); }
`
const Comments = styled.div`margin-top: 12px; border-top: 1px solid ${token.line}; padding-top: 14px; display: flex; flex-direction: column; gap: 10px;`
const CommentBox = styled.div`
  background: ${token.paper}; border: 1px solid ${token.line}; border-radius: 10px; padding: 10px 12px;
  &.reply { margin-left: 20px; }
  strong { font-size: 13px; } span { font-size: 11.5px; color: ${token.inkFaint}; margin-left: 6px; }
  p { margin: 3px 0 0; font-size: 14px; line-height: 1.55; overflow-wrap: anywhere; }
`
const CommentForm = styled.div`display: flex; gap: 8px; align-items: stretch;
  > div { flex: 1; }`
const Empty = styled.div`
  text-align: center; padding: 52px 22px; border: 1px dashed ${token.lineStrong}; border-radius: 14px;
  color: ${token.inkSoft}; display: flex; flex-direction: column; align-items: center; gap: 16px;
  p { margin: 0; max-width: 380px; line-height: 1.65; }
`
const Footer = styled.footer`margin-top: 44px; padding-top: 20px; border-top: 1px solid ${token.line};
  color: ${token.inkFaint}; font-size: 13px; line-height: 1.7; max-width: 640px;`
const BottomNav = styled.nav`
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 45;
  background: rgba(250,246,239,.96); border-top: 1px solid ${token.line};
  padding-bottom: env(safe-area-inset-bottom);
  > div { max-width: 560px; margin: 0 auto; display: flex; align-items: stretch; justify-content: space-around; }
`
const NavGroup = styled(ToggleButtonGroup)`display: contents;`
const NavButton = styled(ToggleButton)`
  flex: 1; border: 0; background: none; cursor: pointer; font: inherit;
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  font-size: 11px; font-weight: 700; color: ${token.inkFaint}; padding: 10px 4px 8px; min-height: 56px;
  &[data-selected] { color: ${token.accent}; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: -3px; }
`
const WriteButton = styled(Button)`
  flex: none; width: 52px; height: 52px; margin: 6px 8px; border-radius: 50%;
  border: 0; background: ${token.accent}; color: #FFF9F2; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  &[data-hovered] { background: ${token.accentDark}; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.4); outline-offset: 2px; }
`
const SheetOverlay = styled(ModalOverlay)`
  position: fixed; inset: 0; z-index: 50; background: rgba(46,33,24,.45);
  display: flex; align-items: flex-end; justify-content: center;
  @media (min-width: 720px) { align-items: center; padding: 20px; }
`
const SheetModal = styled(Modal)`
  width: 100%; max-width: 560px; max-height: 94dvh; overflow-y: auto; outline: none;
  background: ${token.paper}; border-radius: 18px 18px 0 0;
  @media (min-width: 720px) { border-radius: 18px; }
`
const Sheet = styled(Dialog)`padding: 24px 22px calc(24px + env(safe-area-inset-bottom)); outline: none;
  display: flex; flex-direction: column; gap: 16px;`
const SheetHead = styled.div`font-family: var(--font-display), Georgia, serif; display: flex; align-items: center; justify-content: space-between;
  h3 { font-family: var(--font-display), Georgia, serif; font-size: 26px; font-weight: 600; margin: 0; }`
const Preview = styled.div`
  background: ${token.surface}; border: 1px solid ${token.line}; border-top: 4px solid var(--card-color, ${token.lineStrong});
  border-radius: 14px; padding: 20px;
  p { margin: 0 0 10px; font-size: 16.5px; line-height: 1.68; overflow-wrap: anywhere; }
  small { font-size: 13px; font-weight: 600; color: ${token.inkSoft}; }
`
const Note = styled.p`margin: 0; font-size: 12.5px; color: ${token.inkFaint}; line-height: 1.6;`
const ErrorBox = styled.p`margin: 0; background: #F9E2D8; color: ${token.danger}; border-radius: 10px; padding: 11px 14px; font-size: 13.5px; font-weight: 600; line-height: 1.55;`
const SuggestList = styled.div`display: flex; flex-direction: column; border: 1px solid ${token.line}; border-radius: 10px; overflow: hidden; background: ${token.surface};`
const SuggestItem = styled(Button)`
  display: flex; justify-content: space-between; gap: 12px; text-align: left; border: 0; cursor: pointer;
  background: none; padding: 11px 14px; font: inherit; color: ${token.ink};
  & + & { border-top: 1px solid ${token.line}; }
  &[data-hovered] { background: ${token.paper}; }
  small { color: ${token.inkFaint}; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: -3px; }
`
const Swatches = styled(ToggleButtonGroup)`display: flex; gap: 10px; flex-wrap: wrap;`
const Swatch = styled(ToggleButton)`
  width: 40px; height: 40px; border-radius: 10px; cursor: pointer;
  border: 1px solid rgba(46,33,24,.14);
  &[data-selected] { outline: 2px solid ${token.ink}; outline-offset: 2px; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.4); outline-offset: 2px; }
`
const Toast = styled.div`
  position: fixed; left: 18px; right: 18px; margin: 0 auto; width: fit-content; z-index: 60;
  bottom: calc(84px + env(safe-area-inset-bottom)); max-width: calc(100vw - 36px);
  background: ${token.ink}; color: ${token.paper}; font-weight: 600; font-size: 14px;
  padding: 12px 18px; border-radius: 10px; text-align: center; line-height: 1.5;
`
const PageMain = styled.main`max-width: 760px; margin: 0 auto; padding: 44px 20px 150px;`
const Panel = styled.section`background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 14px; padding: 20px; margin-bottom: 24px; line-height: 1.7; font-size: 14.5px;
  p { margin: 0 0 12px; } p:last-child { margin-bottom: 0; }
  code { background: ${token.paper}; border: 1px solid ${token.line}; padding: 2px 8px; border-radius: 6px; font-size: 13px; word-break: break-all; }`
const StatusBadge = styled.span`font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: #E4EAD3; color: #40512A;
  &.tahan { background: #F3E3B3; color: #6B5310; } &.tolak { background: #F3D3CE; color: #7A2436; }`
const KampusGrid = styled.div`display: grid; grid-template-columns: 1fr; gap: 12px; margin-top: 20px;
  @media (min-width: 640px) { grid-template-columns: 1fr 1fr; }`
const KampusCard = styled(Button)`
  text-align: left; background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 14px;
  padding: 18px; display: flex; flex-direction: column; gap: 5px; color: ${token.ink}; font: inherit; cursor: pointer;
  &[data-hovered] { border-color: ${token.lineStrong}; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 2px; }
  small { color: ${token.inkFaint}; } span { font-size: 12.5px; font-weight: 700; color: ${token.accent}; }
`
const SharePreview = styled.div`
  margin: 0 auto; border-radius: 14px; overflow: hidden; background: ${token.surface};
  border: 1px solid ${token.line}; display: flex; align-items: center; justify-content: center;
  &.story { width: min(262px, 72vw); aspect-ratio: 9/16; }
  &.square { width: min(360px, 86vw); aspect-ratio: 1/1; }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
  p { color: ${token.inkFaint}; font-weight: 600; }
`
const FilterNote = styled.div`display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;
  background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 12px; padding: 12px 16px; margin-bottom: 18px; font-size: 14px;`

function RichText({ text, onToken }: { text: string; onToken?: (token: string) => void }) {
  const parts = text.split(/([@#][A-Za-z0-9_]{2,30})/g)
  return <>{parts.map((part, i) => /^[@#]/.test(part)
    ? <TokenChip key={i} onPress={() => onToken?.(part)}>{part}</TokenChip>
    : <span key={i}>{part}</span>)}</>
}

const composerSchema = z.object({
  text: z.string().trim().min(10, 'Pengakuan minimal 10 karakter, biar kerasa ceritanya.').max(MAX_CONFESSION_LENGTH),
  category: z.enum(CATEGORIES),
  color: z.string(),
  alias: z.string().max(24),
  kampus: z.string().max(160).optional(),
})
type ComposerValues = z.infer<typeof composerSchema>
type View = 'papan' | 'saya' | 'kampus' | 'aturan' | 'tentang'

export default function UnsaidBoard() {
  const board = useBoard()
  const { ui } = board
  const boardRef = useRef<HTMLElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const intersection = useIntersection(sentinelRef as React.RefObject<HTMLElement>, { rootMargin: '240px' })
  const [, copyToClipboard] = useCopyToClipboard()
  const [savedAlias, setSavedAlias] = useLocalStorage('unsaid-alias', '')
  const [savedDraft, setSavedDraft] = useLocalStorage('unsaid-draft', '')
  const [deviceId] = useLocalStorage('unsaid-device-id', `device-${Math.random().toString(36).slice(2, 10)}`)
  const [notifState, setNotifState] = useState<'idle' | 'aktif' | 'ditolak' | 'belum-dikonfigurasi' | 'tidak-didukung'>('idle')
  const [formError, setFormError] = useState('')
  const [kampusList, setKampusList] = useState<{ id: string; nama: string; singkatan: string; provinsi: string; kota: string; kelompok: string }[]>([])
  const [kampusQuery, setKampusQuery] = useState('')
  const [view, setView] = useState<View>('papan')
  const [detail, setDetail] = useState<Confession | null>(null)
  const goView = (v: View) => { setView(v); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const [explore, setExplore] = useState<Confession | null>(null)
  const randomCard = () => {
    const pool = board.items.filter((i) => !i.seed)
    const list = pool.length ? pool : board.items
    if (list.length) setExplore(list[Math.floor(Math.random() * list.length)])
  }
  useEffect(() => {
    const handler = (e: Event) => {
      const tokenText = (e as CustomEvent).detail as string
      goView('papan'); ui.setQuery(tokenText); ui.setFilter('Semua')
      boardRef.current?.scrollIntoView({ behavior: 'smooth' })
      ui.showToast(tokenText.startsWith('#') ? `Menampilkan hashtag ${tokenText}` : `Menampilkan yang menyebut ${tokenText}`)
    }
    window.addEventListener('unsaid-token', handler)
    return () => window.removeEventListener('unsaid-token', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('post')
    if (!id) return
    const found = board.items.find((i) => i.id === id)
    if (found) setDetail(found)
    else fetch(`/api/posts/${id}`).then((r) => r.json()).then((d) => { if (d.post) setDetail(d.post) }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.items.length])
  useEffect(() => {
    if (!ui.composerOpen || kampusList.length > 0) return
    import('../../data/kampus.json').then((m) => setKampusList(m.default.kampus))
  }, [ui.composerOpen, kampusList.length])
  const kampusSuggestions = kampusQuery.trim().length >= 2
    ? kampusList.filter((k) => `${k.nama} ${k.singkatan} ${k.kota} ${k.provinsi}`.toLowerCase().includes(kampusQuery.trim().toLowerCase())).slice(0, 6)
    : []

  const form = useForm<ComposerValues>({
    resolver: zodResolver(composerSchema),
    defaultValues: { text: savedDraft || '', category: 'Rahasia', color: CARD_COLORS[0].value, alias: savedAlias || '', kampus: '' },
  })
  const watched = form.watch()
  const [suggestions, setSuggestions] = useState<{ value: string; label: string; detail: string; kind: string }[]>([])
  useEffect(() => {
    const match = watched.text.match(/([@#])([A-Za-z0-9_]{0,30})$/)
    if (!match) { setSuggestions([]); return }
    const kind = match[1] === '@' ? 'mention' : 'hashtag'
    const local = kind === 'hashtag'
      ? [...new Set(board.items.flatMap((i) => [...i.text.matchAll(/#([A-Za-z0-9_]{2,30})/g)].map((m) => m[1].toLowerCase())))]
          .filter((t) => t.startsWith(match[2].toLowerCase())).slice(0, 5)
          .map((t) => ({ value: t, label: `#${t}`, detail: 'hashtag populer', kind }))
      : [...new Set(board.items.map((i) => i.alias).filter((a) => a !== 'Anonim'))]
          .filter((a) => a.toLowerCase().startsWith(match[2].toLowerCase())).slice(0, 5)
          .map((a) => ({ value: a.replace(/\s+/g, '_'), label: `@${a.replace(/\s+/g, '_')}`, detail: 'nama samaran', kind }))
    setSuggestions(local)
    fetch(`/api/suggest?type=${kind}&q=${encodeURIComponent(match[2])}`).then((r) => r.json())
      .then((d) => { if (d.suggestions?.length) setSuggestions(d.suggestions.map((x: any) => ({ ...x, kind }))) }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watched.text])
  const applySuggestion = (value: string, kind: string) => {
    const prefix = kind === 'mention' ? '@' : '#'
    form.setValue('text', watched.text.replace(/([@#])([A-Za-z0-9_]{0,30})$/, `${prefix}${value} `))
    setSuggestions([])
  }
  useEffect(() => { setSavedDraft(watched.text) }, [watched.text, setSavedDraft])
  useEffect(() => {
    if (intersection?.isIntersecting && board.hasMore) board.loadMore()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intersection?.isIntersecting, board.hasMore])

  async function onSubmit(values: ComposerValues) {
    setFormError('')
    const outcome = await board.submit(values)
    if (outcome.kind === 'rejected') { setFormError(outcome.reason); return }
    setSavedAlias(values.alias)
    setSavedDraft('')
    form.reset({ text: '', category: values.category, color: values.color, alias: values.alias, kampus: '' })
    setTimeout(() => boardRef.current?.scrollIntoView({ behavior: 'smooth' }), 80)
  }

  const [shareItem, setShareItem] = useState<Confession | null>(null)
  const [shareFormat, setShareFormat] = useState<ShareFormat>('story')
  const [sharePreview, setSharePreview] = useState('')
  const [shareBusy, setShareBusy] = useState(false)
  useEffect(() => {
    if (!shareItem) { setSharePreview(''); return }
    let url = ''
    renderShareImage(shareItem, shareFormat).then((blob) => {
      url = URL.createObjectURL(blob); setSharePreview(url)
    }).catch(() => setSharePreview(''))
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [shareItem, shareFormat])

  function downloadBlob(blob: Blob) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = `unsaid-${shareFormat}.png`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  async function shareImage() {
    if (!shareItem || shareBusy) return
    setShareBusy(true)
    try {
      const blob = await renderShareImage(shareItem, shareFormat)
      const file = new File([blob], `unsaid-${shareFormat}.png`, { type: 'image/png' })
      const payload = `“${shareItem.text}” — ${shareItem.alias} · Unsaid`
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Unsaid', text: payload })
        ui.showToast('Gambar siap diposting.')
      } else {
        downloadBlob(blob)
        await copyToClipboard(payload)
        ui.showToast('Gambar diunduh, teks disalin. Posting ke WA/sosialmu.')
      }
    } catch { /* batal */ } finally { setShareBusy(false) }
  }
  async function turnOnNotifications() {
    const result = await enableNotifications(deviceId || 'device')
    setNotifState(result)
    ui.showToast(
      result === 'aktif' ? 'Notifikasi Unsaid aktif di perangkat ini.'
        : result === 'ditolak' ? 'Izin notifikasi ditolak. Bisa diubah di pengaturan browser.'
        : result === 'belum-dikonfigurasi' ? 'Notifikasi Firebase belum terhubung ke project-nya.'
        : 'Browser ini belum mendukung notifikasi web.',
    )
  }

  return (
    <App>
      <TopBar><Wrap>
        <Brand>Unsaid</Brand>
        <GhostButton onPress={() => ui.setComposerOpen(true)}><PenLine size={16} /> Tulis Pengakuan</GhostButton>
      </Wrap></TopBar>

      {view === 'papan' && (<>
        <Wrap><Hero>
          <Eyebrow>UNSAID · TULIS YANG TAK TERUCAP</Eyebrow>
          <H1>Tulis yang selama ini cuma kamu simpan sendiri.</H1>
          <Lead>Tempel pengakuan atau curhatanmu di papan. Orang lain bisa memberi hati, peluk, tawa, dan komentar — semuanya tanpa nama.</Lead>
          <Row>
            <PrimaryButton onPress={() => ui.setComposerOpen(true)}><PenLine size={17} /> Tempel Pengakuan</PrimaryButton>
            <GhostButton onPress={() => boardRef.current?.scrollIntoView({ behavior: 'smooth' })}>Lihat Papan <ChevronDown size={17} /></GhostButton>
          </Row>
          <Stats>
            <span><strong>{board.totalVisible}</strong> kartu di papan</span>
            <span><strong>{board.totalReactions.toLocaleString('id-ID')}</strong> reaksi</span>
            <span>moderasi AI berlapis</span>
          </Stats>
          <Row style={{ marginTop: 18 }}>
            <QuietButton onPress={turnOnNotifications}>
              <Bell size={15} /> {notifState === 'aktif' ? 'Notifikasi aktif' : 'Aktifkan notifikasi pengakuan baru'}
            </QuietButton>
          </Row>
          {!firebaseConfigured() && <Note>Notifikasi Firebase menunggu project terhubung.</Note>}
        </Hero></Wrap>

        <Wrap><Main ref={boardRef}>
          <H2>Papan hari ini</H2>
          <Sub>Kartu berlabel <em>Contoh</em> adalah contoh isi papan.{board.serverConfigured ? '' : ' Pengakuan yang kamu tempel tersimpan di perangkat ini.'}</Sub>

          <Toolbar>
            <SearchBox aria-label="Cari pengakuan" value={ui.query} onChange={ui.setQuery}>
              <Search size={17} />
              <TextInput placeholder="Cari pengakuan, nama samaran, kategori…" />
              {ui.query && <IconButton aria-label="Hapus pencarian" onPress={() => ui.setQuery('')}><X size={15} /></IconButton>}
            </SearchBox>
          </Toolbar>
          <FilterBar>
            <FilterSelect label="Kategori" value={ui.filter}
              options={['Semua', ...CATEGORIES].map((c) => ({ id: c, label: c }))}
              onChange={(v) => ui.setFilter(v as typeof ui.filter)} />
            <FilterSelect label="Waktu" value={ui.range || 'semua'}
              options={[{ id: 'semua', label: 'Semua waktu' }, { id: 'hari', label: 'Hari ini' }, { id: 'minggu', label: 'Minggu ini' }]}
              onChange={(v) => ui.setRange(v === 'semua' ? '' : v as typeof ui.range)} />
            <FilterSelect label="Urutkan" value={ui.sort}
              options={[{ id: 'terbaru', label: 'Terbaru' }, { id: 'reaksi', label: 'Reaksi terbanyak' }, { id: 'terpanas', label: 'Terpanas' }]}
              onChange={(v) => ui.setSort(v as typeof ui.sort)} />
            <GhostButton onPress={randomCard} style={{ width: '100%' }}><Shuffle size={15} /> Jelajah Acak</GhostButton>
          </FilterBar>
          {ui.kampusFilter && (
            <FilterNote>
              <span>Papan kampus: <strong>{ui.kampusFilter}</strong></span>
              <QuietButton onPress={() => ui.setKampusFilter('')}><X size={14} /> Semua kampus</QuietButton>
            </FilterNote>
          )}

          {board.visible.length === 0 ? (
            <Empty>
              <p>Belum ada kartu yang cocok. Coba kata lain, atau tempel pengakuan pertamamu.</p>
              <PrimaryButton onPress={() => ui.setComposerOpen(true)}><PenLine size={16} /> Tulis Pengakuan</PrimaryButton>
            </Empty>
          ) : (
            <Masonry>
              {board.visible.map((item) => (
                <ConfessionCard key={item.id} item={item} reactedKeys={board.reacted[item.id] || []}
                  onReact={board.react} onReport={board.report} onShare={setShareItem} onComment={board.comment}
                  onDetail={setDetail} onKampus={(nama) => ui.setKampusFilter(nama)} />
              ))}
            </Masonry>
          )}
          <div ref={sentinelRef} aria-hidden="true" />
          <Footer>
            Jaga papan tetap aman: jangan tulis nama lengkap, alamat, nomor telepon, atau data pribadi orang lain.
            Kartu yang dilaporkan 3 kali otomatis disembunyikan.
          </Footer>
        </Main></Wrap>
      </>)}

      {view === 'saya' && <MyPage deviceId={board.myDeviceId} onShare={setShareItem} showToast={ui.showToast} />}
      {view === 'kampus' && <KampusPage items={board.items} onPick={(nama) => { ui.setKampusFilter(nama); goView('papan') }} />}
      {view === 'aturan' && <InfoPage kind="aturan" />}
      {view === 'tentang' && <InfoPage kind="tentang" />}

      <BottomNav aria-label="Navigasi utama"><div>
        <NavGroup aria-label="Halaman" selectionMode="single" disallowEmptySelection
          selectedKeys={[view === 'tentang' ? 'aturan' : view]}
          onSelectionChange={(keys) => { const k = [...keys][0]; if (k) goView(k as View) }}>
          <NavButton id="papan"><Home size={20} /><span>Papan</span></NavButton>
          <NavButton id="kampus"><GraduationCap size={20} /><span>Kampus</span></NavButton>
        </NavGroup>
        <WriteButton aria-label="Tulis pengakuan" onPress={() => ui.setComposerOpen(true)}><PenLine size={22} /></WriteButton>
        <NavGroup aria-label="Halaman lain" selectionMode="single" disallowEmptySelection
          selectedKeys={[view === 'tentang' ? 'aturan' : view]}
          onSelectionChange={(keys) => { const k = [...keys][0]; if (k) goView(k as View) }}>
          <NavButton id="saya"><UserRound size={20} /><span>Saya</span></NavButton>
          <NavButton id="aturan"><ScrollText size={20} /><span>Aturan</span></NavButton>
        </NavGroup>
      </div></BottomNav>

      {/* Composer */}
      <SheetOverlay isOpen={ui.composerOpen} onOpenChange={ui.setComposerOpen} isDismissable>
        <SheetModal><Sheet aria-label="Tempel pengakuan">
          <SheetHead><Heading slot="title">Tempel pengakuan</Heading>
            <IconButton aria-label="Tutup" onPress={() => ui.setComposerOpen(false)}><X size={20} /></IconButton></SheetHead>
          <Preview style={{ ['--card-color' as string]: watched.color }}>
            <p>{watched.text.trim() || 'Pengakuanmu akan tampil seperti ini…'}</p>
            <small>{watched.alias.trim() || 'Anonim'} · {watched.category}</small>
          </Preview>
          <form onSubmit={form.handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Field>
              <FieldLabel>Pengakuan</FieldLabel>
              <TextAreaInput value={watched.text} maxLength={MAX_CONFESSION_LENGTH}
                onChange={(e) => form.setValue('text', e.target.value)}
                placeholder="Tulis pengakuanmu… sebut @nama_samaran atau #topik bila perlu." />
            </Field>
            <Note style={{ textAlign: 'right' }}>{watched.text.length}/{MAX_CONFESSION_LENGTH} · ketik @ untuk mention, # untuk hashtag</Note>
            {suggestions.length > 0 && (
              <SuggestList>
                {suggestions.map((sg) => (
                  <SuggestItem key={sg.label} onPress={() => applySuggestion(sg.value, sg.kind)}>
                    <strong>{sg.label}</strong><small>{sg.detail}</small>
                  </SuggestItem>
                ))}
              </SuggestList>
            )}
            <div>
              <FieldLabel>Kategori</FieldLabel>
              <ChipRow aria-label="Kategori" selectionMode="single" disallowEmptySelection style={{ marginTop: 8, marginBottom: 0 }}
                selectedKeys={[watched.category]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k) form.setValue('category', k as Category) }}>
                {CATEGORIES.map((c) => <Chip key={c} id={c}>{c}</Chip>)}
              </ChipRow>
            </div>
            <div>
              <FieldLabel>Warna kartu</FieldLabel>
              <Swatches aria-label="Warna kartu" selectionMode="single" disallowEmptySelection style={{ marginTop: 8 }}
                selectedKeys={[watched.color]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k) form.setValue('color', String(k)) }}>
                {CARD_COLORS.map((c) => <Swatch key={c.value} id={c.value} aria-label={c.name} style={{ background: c.value }} />)}
              </Swatches>
            </div>
            <Field>
              <FieldLabel>Nama samaran (opsional)</FieldLabel>
              <TextInput value={watched.alias} maxLength={24} placeholder="Anonim"
                onChange={(e) => form.setValue('alias', e.target.value)} />
            </Field>
            <Field>
              <FieldLabel>Kampus (opsional)</FieldLabel>
              <TextInput value={kampusQuery} placeholder="Ketik nama kampus, mis. Mardira / UGM…"
                onChange={(e) => { setKampusQuery(e.target.value); form.setValue('kampus', '') }} />
            </Field>
            {watched.kampus && <Note>Terpilih: <strong>{watched.kampus}</strong></Note>}
            {kampusSuggestions.length > 0 && (
              <SuggestList>
                {kampusSuggestions.map((k) => (
                  <SuggestItem key={k.id} onPress={() => { form.setValue('kampus', k.nama); setKampusQuery(k.nama) }}>
                    <span><strong>{k.nama}</strong>{k.singkatan ? ` (${k.singkatan})` : ''}</span>
                    <small>{k.kelompok} · {k.kota}{k.kota ? ', ' : ''}{k.provinsi}</small>
                  </SuggestItem>
                ))}
              </SuggestList>
            )}
            {(formError || form.formState.errors.text?.message) && (
              <ErrorBox>{formError || form.formState.errors.text?.message}</ErrorBox>
            )}
            <PrimaryButton type="submit" isDisabled={board.submitting} style={{ width: '100%' }}>
              <Send size={16} /> {board.submitting ? 'Memeriksa moderasi…' : 'Tempel ke Papan'}
            </PrimaryButton>
            <Note style={{ textAlign: 'center' }}>Moderasi AI server-side + filter lokal, batas {MAX_CONFESSION_LENGTH} karakter, jeda 30 detik. Yang meragukan masuk antrean.</Note>
          </form>
        </Sheet></SheetModal>
      </SheetOverlay>

      {/* Jelajah acak */}
      <SheetOverlay isOpen={!!explore} onOpenChange={(open) => { if (!open) setExplore(null) }} isDismissable>
        <SheetModal><Sheet aria-label="Jelajah satu-satu">
          <SheetHead><Heading slot="title">Jelajah satu-satu</Heading>
            <IconButton aria-label="Tutup" onPress={() => setExplore(null)}><X size={20} /></IconButton></SheetHead>
          {explore && <>
            <Preview style={{ ['--card-color' as string]: explore.color }}>
              <p>{explore.text}</p>
              <small>{explore.alias} · {explore.category}{explore.kampus ? ` · ${explore.kampus}` : ''}</small>
            </Preview>
            <PrimaryButton onPress={randomCard} style={{ width: '100%' }}>Kartu Berikutnya</PrimaryButton>
            <GhostButton onPress={() => { setShareItem(explore); setExplore(null) }} style={{ width: '100%' }}>Bagikan sebagai Gambar</GhostButton>
          </>}
        </Sheet></SheetModal>
      </SheetOverlay>

      {/* Detail */}
      <SheetOverlay isOpen={!!detail} onOpenChange={(open) => { if (!open) setDetail(null) }} isDismissable>
        <SheetModal><Sheet aria-label="Detail pengakuan">
          <SheetHead><Heading slot="title">Detail pengakuan</Heading>
            <IconButton aria-label="Tutup" onPress={() => setDetail(null)}><X size={20} /></IconButton></SheetHead>
          {detail && <>
            <Preview style={{ ['--card-color' as string]: detail.color }}>
              <p>{detail.text}</p>
              <small>{detail.alias} · {detail.category}{detail.kampus ? ` · ${detail.kampus}` : ''}</small>
            </Preview>
            <Note>{formatDistanceToNow(detail.at, { addSuffix: true, locale: localeId })} · {detail.comments.length} komentar</Note>
            <PrimaryButton onPress={() => { setShareItem(detail); setDetail(null) }} style={{ width: '100%' }}>
              <Share2 size={16} /> Bagikan sebagai Gambar
            </PrimaryButton>
            <GhostButton style={{ width: '100%' }} onPress={async () => {
              await copyToClipboard(`${window.location.origin}/?post=${detail.id}`)
              ui.showToast('Tautan langsung pengakuan disalin.')
            }}>Salin Tautan Langsung</GhostButton>
          </>}
        </Sheet></SheetModal>
      </SheetOverlay>

      {/* Share gambar */}
      <SheetOverlay isOpen={!!shareItem} onOpenChange={(open) => { if (!open) setShareItem(null) }} isDismissable>
        <SheetModal><Sheet aria-label="Bagikan sebagai gambar">
          <SheetHead><Heading slot="title">Bagikan sebagai gambar</Heading>
            <IconButton aria-label="Tutup" onPress={() => setShareItem(null)}><X size={20} /></IconButton></SheetHead>
          <Segmented aria-label="Format gambar" selectionMode="single" disallowEmptySelection
            selectedKeys={[shareFormat]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k) setShareFormat(k as ShareFormat) }}>
            <ToggleButton id="story">Story 9:16</ToggleButton>
            <ToggleButton id="square">Persegi 1:1</ToggleButton>
          </Segmented>
          <SharePreview className={shareFormat}>
            {sharePreview
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={sharePreview} alt="Pratinjau kartu gambar pengakuan" />
              : <p>Menyiapkan gambar…</p>}
          </SharePreview>
          <PrimaryButton onPress={shareImage} isDisabled={shareBusy} style={{ width: '100%' }}>
            <Share2 size={16} /> {shareBusy ? 'Menyiapkan…' : 'Bagikan Gambar ke WA / Sosial'}
          </PrimaryButton>
          <GhostButton style={{ width: '100%' }} onPress={async () => {
            if (!shareItem) return
            downloadBlob(await renderShareImage(shareItem, shareFormat))
            ui.showToast('Gambar PNG diunduh.')
          }}>Unduh PNG</GhostButton>
          <Note style={{ textAlign: 'center' }}>Gambar 1080px, tajam untuk WA Story, status, dan feed sosial.</Note>
        </Sheet></SheetModal>
      </SheetOverlay>

      {ui.toast && <Toast role="status">{ui.toast}</Toast>}
    </App>
  )
}

function ConfessionCard({ item, reactedKeys, onReact, onReport, onShare, onComment, onKampus, onDetail }: {
  item: Confession
  reactedKeys: ReactionKey[]
  onReact: (id: string, key: ReactionKey) => void
  onReport: (id: string) => void
  onShare: (item: Confession) => void
  onComment: (id: string, alias: string, text: string, parentId?: string) => boolean
  onKampus: (nama: string) => void
  onDetail: (item: Confession) => void
}) {
  const [open, setOpen] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentAlias, setCommentAlias] = useLocalStorage('unsaid-alias', '')
  const [replyTo, setReplyTo] = useState<string | undefined>(undefined)
  const sendComment = () => {
    if (commentText.trim().length >= 2 && onComment(item.id, commentAlias || '', commentText.trim(), replyTo)) {
      setCommentText(''); setReplyTo(undefined)
    }
  }
  return (
    <Card style={{ ['--card-color' as string]: item.color }}>
      <CardMeta>
        <CategoryLabel>{item.category}</CategoryLabel>
        {item.seed && <SeedLabel>Contoh</SeedLabel>}
        <TimeLabel>{formatDistanceToNow(item.at, { addSuffix: true, locale: localeId })}</TimeLabel>
      </CardMeta>
      <CardText onClick={() => onDetail(item)}>
        <RichText text={item.text} onToken={(t) => window.dispatchEvent(new CustomEvent('unsaid-token', { detail: t }))} />
      </CardText>
      <Alias>— {item.alias}</Alias>
      {item.kampus && <div style={{ marginBottom: 12 }}><QuietButton onPress={() => onKampus(item.kampus as string)}>{item.kampus}</QuietButton></div>}
      <CardActions>
        <ToggleButtonGroup aria-label="Reaksi" selectionMode="multiple" style={{ display: 'inline-flex', flexWrap: 'nowrap' }}
          selectedKeys={reactedKeys}
          onSelectionChange={(keys) => {
            const next = [...keys] as ReactionKey[]
            const changed = REACTIONS.map((r) => r.key).find((k) => next.includes(k) !== reactedKeys.includes(k))
            if (changed) onReact(item.id, changed)
          }}>
          {REACTIONS.map(({ key, label, Icon }) => (
            <ReactionButton key={key} id={key} aria-label={label}>
              <Icon size={17} /> {item.reactions[key]}
            </ReactionButton>
          ))}
        </ToggleButtonGroup>
        <IconButton aria-label="Komentar" onPress={() => setOpen((v) => !v)}>
          <MessageCircle size={16} /> {item.comments.length}
        </IconButton>
        <IconButton aria-label="Bagikan sebagai gambar" onPress={() => onShare(item)}><Share2 size={16} /></IconButton>
        <span style={{ marginLeft: 'auto' }}>
          <IconButton aria-label="Laporkan kartu" onPress={() => onReport(item.id)}><Flag size={15} /></IconButton>
        </span>
      </CardActions>
      {open && (
        <Comments>
          {item.comments.length === 0 && <Note>Belum ada komentar. Jadilah yang pertama menyemangati.</Note>}
          {item.comments.map((c) => (
            <CommentBox key={c.id} className={c.parentId ? 'reply' : ''}>
              <strong>{c.alias}</strong>
              <span>{formatDistanceToNow(c.at, { addSuffix: true, locale: localeId })}</span>
              <p>{c.text}</p>
              <QuietButton onPress={() => setReplyTo(c.id)}>Balas</QuietButton>
            </CommentBox>
          ))}
          <Field>
            <FieldLabel>Nama samaran (opsional)</FieldLabel>
            <TextInput value={commentAlias || ''} maxLength={24} placeholder="Anonim"
              onChange={(e) => setCommentAlias(e.target.value)} />
          </Field>
          <CommentForm>
            <Field aria-label="Komentar">
              <TextInput value={commentText} maxLength={240}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') sendComment() }}
                placeholder={replyTo ? 'Balas komentar…' : 'Komentar anonim…'} />
            </Field>
            <PrimaryButton aria-label="Kirim komentar" onPress={sendComment} style={{ padding: '12px 16px' }}>
              <Send size={16} />
            </PrimaryButton>
          </CommentForm>
        </Comments>
      )}
    </Card>
  )
}

function MyPage({ deviceId, onShare, showToast }: {
  deviceId: string; onShare: (item: Confession) => void; showToast: (t: string) => void
}) {
  const [mine, setMine] = useState<Confession[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState('')
  const [editText, setEditText] = useState('')
  const [replyText, setReplyText] = useState<Record<string, string>>({})
  const [recovery] = useLocalStorage('unsaid-recovery-code', '')
  const [claimCode, setClaimCode] = useState('')
  const [, copy] = useCopyToClipboard()
  const load = async () => {
    if (!deviceId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/me/posts?deviceId=${encodeURIComponent(deviceId)}`)
      const data = await res.json()
      setMine(data.posts || [])
    } catch { setMine([]) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [deviceId]) // eslint-disable-line react-hooks/exhaustive-deps
  const unread = mine.reduce((n, p) => n + p.comments.filter((c) => !c.readAt && c.ownerId !== deviceId).length, 0)
  return (
    <PageMain>
      <H2>Pengakuan Saya</H2>
      <Sub>Satu HP satu ID akun. Hapus cookie/data tidak mengubah ID; ganti browser di HP yang sama diantisipasi lewat pemetaan sidik jari. Browser membatasi sinyal demi privasi, jadi simpan kode pemulihanmu untuk klaim yang pasti.</Sub>
      <Panel>
        <p><strong>ID perangkat:</strong> <code>{deviceId || 'memuat…'}</code></p>
        {recovery
          ? <p><strong>Kode pemulihan:</strong> <code>{recovery}</code>{' '}
              <QuietButton onPress={() => { copy(recovery); showToast('Kode pemulihan disalin. Simpan baik-baik.') }}>Salin</QuietButton></p>
          : <p>Kode pemulihan muncul saat akun perangkat pertama dibuat di browser ini.</p>}
        <CommentForm>
          <Field aria-label="Kode pemulihan">
            <TextInput value={claimCode} onChange={(e) => setClaimCode(e.target.value)} placeholder="Punya kode pemulihan? Tempel di sini" />
          </Field>
          <GhostButton onPress={async () => {
            const id = await claimWithCode(claimCode.trim())
            showToast(id ? 'Akun berhasil diklaim di perangkat ini.' : 'Kode pemulihan tidak ditemukan.')
            if (id) setTimeout(() => window.location.reload(), 600)
          }}>Klaim Akun</GhostButton>
        </CommentForm>
      </Panel>
      {unread > 0 && <Row style={{ marginBottom: 20 }}><GhostButton onPress={async () => {
        await fetch('/api/me/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId }) })
        showToast('Semua komentar ditandai dibaca.'); load()
      }}>Tandai {unread} komentar baru dibaca</GhostButton></Row>}
      {loading ? <Note>Memuat pengakuanmu…</Note>
        : mine.length === 0 ? <Empty><p>Belum ada pengakuan dari perangkat ini. Tempel pengakuan pertamamu dari tombol tulis di bawah.</p></Empty>
        : mine.map((item) => (
          <Card key={item.id} style={{ ['--card-color' as string]: item.color }}>
            <CardMeta>
              <CategoryLabel>{item.category}</CategoryLabel>
              <StatusBadge className={item.status}>{item.status === 'lolos' ? 'Tampil' : item.status === 'tahan' ? 'Antrean moderasi' : 'Ditolak'}</StatusBadge>
              <TimeLabel>{formatDistanceToNow(item.at, { addSuffix: true, locale: localeId })}</TimeLabel>
            </CardMeta>
            {editing === item.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Field aria-label="Edit pengakuan">
                  <TextAreaInput value={editText} maxLength={500} onChange={(e) => setEditText(e.target.value)} />
                </Field>
                <Row>
                  <PrimaryButton onPress={async () => {
                    const res = await fetch(`/api/posts/${item.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId, text: editText }) })
                    const data = await res.json()
                    showToast(data.ok ? 'Pengakuan diperbarui, moderasi ulang selesai.' : 'Gagal memperbarui pengakuan.')
                    setEditing(''); load()
                  }}>Simpan</PrimaryButton>
                  <GhostButton onPress={() => setEditing('')}>Batal</GhostButton>
                </Row>
              </div>
            ) : <CardText style={{ cursor: 'default' }}>{item.text}</CardText>}
            {item.moderationReason && item.status !== 'lolos' && <Note style={{ marginBottom: 10 }}>Alasan moderasi: {item.moderationReason}</Note>}
            <Alias>— {item.alias}{item.kampus ? ` · ${item.kampus}` : ''}</Alias>
            <CardActions>
              {REACTIONS.map(({ key, label, Icon }) => (
                <span key={key} aria-label={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 10px', fontWeight: 600, fontSize: 13.5, color: token.inkSoft }}>
                  <Icon size={17} /> {item.reactions[key]}
                </span>
              ))}
              <IconButton onPress={() => onShare(item)}><Share2 size={16} /> Gambar</IconButton>
              <IconButton onPress={() => { setEditing(item.id); setEditText(item.text) }}>Edit</IconButton>
              <span style={{ marginLeft: 'auto' }}>
                <IconButton aria-label="Hapus pengakuan" onPress={async () => {
                  const res = await fetch(`/api/posts/${item.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' })
                  showToast((await res.json()).ok ? 'Pengakuan dihapus.' : 'Gagal menghapus.')
                  load()
                }}><Trash2 size={15} /> Hapus</IconButton>
              </span>
            </CardActions>
            <Comments>
              {item.comments.length === 0 && <Note>Belum ada komentar masuk.</Note>}
              {item.comments.map((c) => (
                <CommentBox key={c.id} className={c.parentId ? 'reply' : ''}>
                  <strong>{c.alias}</strong>
                  <span>{formatDistanceToNow(c.at, { addSuffix: true, locale: localeId })}{!c.readAt && c.ownerId !== deviceId ? ' · baru' : ''}</span>
                  <p>{c.text}</p>
                  <CommentForm>
                    <Field aria-label="Balas komentar">
                      <TextInput value={replyText[c.id] || ''} maxLength={240}
                        onChange={(e) => setReplyText({ ...replyText, [c.id]: e.target.value })} placeholder="Balas komentar ini…" />
                    </Field>
                    <PrimaryButton aria-label="Balas" style={{ padding: '12px 16px' }} onPress={async () => {
                      const text = (replyText[c.id] || '').trim()
                      if (text.length < 2) return
                      await fetch(`/api/posts/${item.id}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId, alias: item.alias, text, parentId: c.id }) })
                      setReplyText({ ...replyText, [c.id]: '' }); showToast('Balasan terkirim.'); load()
                    }}><Send size={16} /></PrimaryButton>
                    {c.ownerId === deviceId && <IconButton aria-label="Hapus komentar" onPress={async () => {
                      await fetch(`/api/comments/${c.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' }); load()
                    }}><Trash2 size={15} /></IconButton>}
                  </CommentForm>
                </CommentBox>
              ))}
            </Comments>
          </Card>
        ))}
    </PageMain>
  )
}

function KampusPage({ items, onPick }: { items: Confession[]; onPick: (nama: string) => void }) {
  const [list, setList] = useState<{ id: string; nama: string; singkatan: string; provinsi: string; kota: string; kelompok: string }[]>([])
  const [q, setQ] = useState('')
  useEffect(() => { import('../../data/kampus.json').then((m) => setList(m.default.kampus)) }, [])
  const counts = new Map<string, number>()
  items.forEach((i) => { if (i.kampus) counts.set(i.kampus, (counts.get(i.kampus) || 0) + 1) })
  const shown = list.filter((k) => !q || `${k.nama} ${k.singkatan} ${k.kota} ${k.provinsi}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <PageMain>
      <H2>Papan Kampus</H2>
      <Sub>Pilih kampus untuk melihat pengakuan dari kampus itu. Data kampus berbasis PDDikti.</Sub>
      <SearchBox aria-label="Cari kampus" value={q} onChange={setQ}>
        <Search size={17} />
        <TextInput placeholder="Cari kampus, kota, provinsi…" />
        {q && <IconButton aria-label="Hapus pencarian" onPress={() => setQ('')}><X size={15} /></IconButton>}
      </SearchBox>
      <KampusGrid>
        {shown.map((k) => (
          <KampusCard key={k.id} onPress={() => onPick(k.nama)}>
            <strong>{k.nama}</strong>
            <small>{k.kelompok} · {k.kota}{k.kota ? ', ' : ''}{k.provinsi}</small>
            <span>{counts.get(k.nama) || 0} pengakuan di papan</span>
          </KampusCard>
        ))}
      </KampusGrid>
    </PageMain>
  )
}

function InfoPage({ kind }: { kind: 'aturan' | 'tentang' }) {
  return (
    <PageMain>
      <H2>{kind === 'aturan' ? 'Aturan Papan' : 'Tentang Unsaid'}</H2>
      <Sub>{kind === 'aturan' ? 'Agar papan tetap aman untuk semua orang.' : 'Papan pengakuan anonim untuk kampus dan umum.'}</Sub>
      <Panel>
        {kind === 'aturan' ? <>
          <p><strong>Jaga orang lain.</strong> Jangan tulis nama lengkap, alamat, nomor telepon, atau data pribadi siapa pun. Fitnah, doxing, pelecehan, ancaman, dan spam ditahan atau ditolak moderasi.</p>
          <p><strong>Moderasi berlapis.</strong> Pengakuan dinilai AI dan filter lokal sebelum tampil. Yang meragukan masuk antrean. Kartu yang dilaporkan 3 perangkat berbeda otomatis disembunyikan.</p>
          <p><strong>Satu HP satu ID.</strong> Akunmu terikat perangkat lewat sidik jari browser. Hapus cookie tidak mengubah ID, ganti browser di HP yang sama diantisipasi pemetaan sidik jari. Simpan kode pemulihan di halaman Saya untuk klaim yang pasti, karena browser membatasi sinyal demi privasi.</p>
          <p><strong>Butuh bantuan?</strong> Bila kamu sedang tertekan, cerita ke orang terdekat atau tenaga profesional. Papan ini tempat curhat, bukan pengganti bantuan darurat.</p>
        </> : <>
          <p><strong>Unsaid — tulis yang tak terucap.</strong> Papan pengakuan anonim: tempel, beri reaksi, komentar, lalu bagikan sebagai gambar ke WA dan sosial.</p>
          <p>Dibangun dengan Next.js, React Aria, Emotion, Neon, moderasi AI Bynara, dan notifikasi Firebase. Data kampus berbasis PDDikti.</p>
          <p>Pengakuanmu bisa dikelola di halaman Saya: edit, hapus, balas komentar, dan lihat status moderasinya.</p>
        </>}
      </Panel>
    </PageMain>
  )
}
