'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { usePathname, useRouter } from 'next/navigation'
import styled from '@emotion/styled'
import {
  Button, Menu, MenuItem, MenuTrigger, Popover,
  ToggleButton, ToggleButtonGroup,
} from 'react-aria-components'
import { BottomSheet } from './BottomSheet'
import {
  ArrowLeft, ArrowUpRight, Bell, Briefcase, ChevronDown, Clock3, EyeOff, Flag, Flame, GraduationCap, HandHeart, Heart,
  HeartHandshake, Home, Instagram, Laugh, LayoutList, Link2, MessageCircle, MessagesSquare, MoreHorizontal, Pencil, PenLine, Quote, Scale, ScrollText, Search, SearchX,
  CalendarDays, LoaderCircle, Send, Share2, ShieldCheck, Shuffle, Smartphone, Sun, Trash2, TrendingUp, UserRound, X,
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
import { motion, useReducedMotion } from 'motion/react'
import { claimWithCode } from '../../infrastructure/device-identity'
import { useBoard } from '../hooks/use-board'
import type { ShareFormat } from '../share-image'
const loadShareImage = () => import('../share-image').then((m) => m.renderShareImage)
const ConfessionEditor = dynamic(() => import('./ConfessionEditor'), {
  ssr: false,
  loading: () => (
    <div aria-label="Memuat editor" role="status" style={{ minHeight: 118, borderRadius: 14, background: '#1E1E1E', padding: '16px 14px' }}>
      {['92%', '78%', '46%'].map((w, i) => (
        <div key={i} aria-hidden="true" className="unsaid-skel-line" style={{ width: w, height: 14, marginBottom: i === 2 ? 0 : 12 }} />
      ))}
    </div>
  ),
})
import {
  token, shadowCard, shadowPop, instagramGradient, PrimaryButton, GhostButton, QuietButton, IconButton, Chip,
  Field, FieldLabel, TextInput, TextAreaInput, SearchBox, FilterSheetPill, FilterPill,
} from '../ui'

const REACTIONS: { key: ReactionKey; label: string; Icon: typeof Heart }[] = [
  { key: 'hati', label: 'Hati', Icon: Heart },
  { key: 'api', label: 'Api', Icon: Flame },
  { key: 'tertawa', label: 'Tertawa', Icon: Laugh },
]

const CATEGORY_THEME: Record<Category, { Icon: typeof Heart; bg: string; ink: string; bar: string }> = {
  'Cinta': { Icon: Heart, bg: token.neutralSoft, ink: token.inkSoft, bar: '#B9C0CC' },
  'Sekolah/Kampus': { Icon: GraduationCap, bg: token.neutralSoft, ink: token.inkSoft, bar: '#B9C0CC' },
  'Kerja': { Icon: Briefcase, bg: token.neutralSoft, ink: token.inkSoft, bar: '#B9C0CC' },
  'Keluarga': { Icon: Home, bg: token.neutralSoft, ink: token.inkSoft, bar: '#B9C0CC' },
  'Rahasia': { Icon: EyeOff, bg: token.neutralSoft, ink: token.inkSoft, bar: '#B9C0CC' },
  'Lucu': { Icon: Laugh, bg: token.neutralSoft, ink: token.inkSoft, bar: '#B9C0CC' },
}

/* ---------- Emotion layout: profesional modern ---------- */
const App = styled.div`min-height: 100dvh; background: ${token.paper}; color: ${token.ink};`
/* Page wrapper luar: tanpa padding/margin global; jarak diatur di dalam tiap section. */
const Wrap = styled.div`width: 100%; max-width: 640px; margin: 0 auto; padding: 0;
  @media (min-width: 700px) { border-left: 1px solid ${token.line}; border-right: 1px solid ${token.line}; }`
const TopBar = styled.header`
  position: sticky; top: 0; z-index: 40;
  background: rgba(16,16,16,.92); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid ${token.line};
  > div { padding: 7px 16px; }
`
const MastMeta = styled.div`display: none;`
const MastRow = styled.div`display: flex; align-items: center; justify-content: space-between; gap: 14px;`
const Brand = styled.span`display: inline-flex; align-items: center; gap: 8px; font-size: 19px; line-height: 1; font-weight: 800; letter-spacing: -.03em;
  i { width: 28px; height: 28px; border-radius: 50%; background: ${token.surfaceRaised}; border: 1px solid ${token.lineStrong}; color: ${token.ink}; font-style: normal;
      display: inline-flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 800;
      box-shadow: none; }`
const Hero = styled.section`position: relative; padding: 16px 16px 14px;
  &::before { content: ''; position: absolute; inset: 0 0 auto; height: 420px; pointer-events: none;
    background-image: radial-gradient(circle, #2C2C2C 1.2px, transparent 1.2px); background-size: 22px 22px;
    -webkit-mask-image: linear-gradient(180deg, rgba(0,0,0,.55), transparent 78%); mask-image: linear-gradient(180deg, rgba(0,0,0,.55), transparent 78%); }
  > * { position: relative; }`
const HeroGrid = styled.div`display: block;`
const HeroCards = styled.div`display: none;`
const MiniCard = styled.div`position: absolute; width: min(300px, 82%); background: ${token.surfaceRaised};
  border: 1px solid ${token.line}; border-radius: 18px; padding: 16px 18px;
  p { margin: 8px 0 10px; font-size: 15px; font-weight: 650; line-height: 1.55; }
  small { color: ${token.inkFaint}; font-weight: 600; font-size: 12px; }
  &.back { top: 0; right: 0; transform: rotate(3.5deg); opacity: .92; }
  &.front { bottom: 0; left: 0; transform: rotate(-2.5deg); }`
const SectionEyebrow = styled.p`margin: 0 0 8px; display: flex; align-items: center; gap: 10px;
  font-size: 11.5px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: ${token.accentDark};
  &::after { content: ''; height: 1px; flex: 0 0 44px; background: ${token.lineStrong}; }`
const Eyebrow = styled.p`margin: 0 0 14px; display: inline-flex; align-items: center; gap: 8px;
  font-size: 12px; font-weight: 700; letter-spacing: .04em; color: ${token.accentDark};
  background: ${token.surfaceRaised}; border: 1px solid ${token.line}; border-radius: 999px; padding: 6px 12px;
  &::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: ${token.accent}; }`
const H1 = styled.h1`
  font-weight: 800; letter-spacing: -.03em;
  font-size: clamp(24px, 6.4vw, 31px); line-height: 1.18; margin: 0 0 10px; max-width: 560px;
  em { font-style: normal; color: ${token.accentDark}; }
`
const Lead = styled.p`margin: 0 0 14px; font-size: 15px; line-height: 1.5; color: ${token.inkSoft}; max-width: 560px;`
const Row = styled.div`display: flex; flex-wrap: wrap; gap: 12px; align-items: center;`
const HeroActions = styled.div`display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%;
  > button { width: 100%; min-width: 0; min-height: 40px; height: 40px; padding: 0 8px; justify-content: center; white-space: nowrap; font-size: 14px; font-weight: 650; gap: 7px; }
  > button svg { flex: none; width: 16px; height: 16px; }
  @media (max-width: 359px) { grid-template-columns: 1fr; }`
const Stats = styled.div`margin: 14px -16px 0; display: flex; gap: 0;
  border-top: 1px solid ${token.line}; border-bottom: 1px solid ${token.line}; overflow: hidden;
  > span { flex: 1; min-width: 0; padding: 9px 14px; font-size: 12px; font-weight: 550; color: ${token.inkFaint}; line-height: 1.45; }
  > span + span { border-left: 1px solid ${token.line}; }
  strong { display: block; color: ${token.ink}; font-size: 16px; font-weight: 750; letter-spacing: -.02em; }
  svg { display: none; }`
const Main = styled.main`padding: 14px 16px 96px;`
const H2 = styled.h2`font-weight: 750; font-size: clamp(20px, 5.5vw, 26px); letter-spacing: -.025em; margin: 0 0 6px;`
const Sub = styled.p`margin: 0 0 16px; color: ${token.inkFaint}; font-size: 13.5px; line-height: 1.6; max-width: 620px;`
const Toolbar = styled.div`display: flex; flex-direction: column; gap: 12px; margin-bottom: 12px;
  @media (min-width: 720px) { flex-direction: row; align-items: center; }`
/* Filter gaya Threads: tab kategori full-bleed di atas hairline, lalu
   pill waktu/urut/jelajah satu baris grid sama tinggi di bawahnya. */
const FilterRow = styled.div`
  display: flex; flex-direction: column; gap: 10px;
  margin: 0 -16px 12px; padding: 0;
  && [role='radiogroup'] > button { border: 0 !important; background: none !important; border-radius: 0; padding: 10px 12px 9px;
    min-height: 42px; color: ${token.inkFaint}; font-weight: 600; position: relative; }
  && [role='radiogroup'] > button[data-selected] { background: none !important; color: ${token.ink}; font-weight: 750; }
  && [role='radiogroup'] > button[data-selected]::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: -1px;
    height: 2px; border-radius: 999px; background: ${token.ink}; }
`
const FilterActions = styled.div`
  display: grid; grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr) minmax(0, .92fr); gap: 8px; padding: 0 16px;
  > button { width: 100%; min-width: 0; max-width: 100%; overflow: hidden; height: 38px; min-height: 38px; justify-content: center;
    padding: 0 10px; font-size: 13px; gap: 4px; }
  @media (max-width: 359px) { > button { font-size: 12.5px; padding: 0 6px; } }
`
const Segmented = styled(ToggleButtonGroup)`
  display: flex; border: 1px solid ${token.line}; border-radius: 999px; padding: 4px; background: ${token.neutralSoft};
  button {
    flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    border: 0; background: transparent; border-radius: 999px; padding: 8px 13px; min-height: 38px;
    font: inherit; font-weight: 600; font-size: 13.5px; color: ${token.inkSoft}; cursor: pointer; white-space: nowrap;
  }
  button[data-selected] { background: ${token.line}; color: ${token.ink}; }
  button[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 1px; }
`
const ChipRow = styled(ToggleButtonGroup)`
  display: flex; width: 100%; min-width: 0; flex-wrap: nowrap; gap: 2px; min-height: 42px; align-items: stretch;
  margin: 0; padding: 0 16px; box-sizing: border-box;
  overflow-x: auto; overflow-y: hidden; scrollbar-width: none;
  scroll-padding-inline: 16px; overscroll-behavior-x: contain;
  border-bottom: 1px solid ${token.line};
  &::-webkit-scrollbar { display: none; }
  > button { flex: none; }
  > button:first-of-type { padding-left: 0; }
  > button:first-of-type[data-selected]::after { left: 0; }
`
const CategoryPicker = styled(ToggleButtonGroup)`
  display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;
  > button {
    flex: none; min-height: 32px; padding: 0 12px; border-radius: 999px;
    border: 1px solid ${token.lineStrong}; background: transparent;
    color: ${token.inkSoft}; font-size: 13px; font-weight: 600; line-height: 1;
    white-space: nowrap; -webkit-tap-highlight-color: transparent;
  }
  > button[data-selected] { background: ${token.ink}; border-color: ${token.ink}; color: #101010; font-weight: 700; }
  > button[data-pressed] { transform: scale(.96); }
`
const Masonry = styled.div`margin: 0 -16px; min-height: 420px;`
const Card = styled.article`
  position: relative; margin: 0; overflow: hidden; isolation: isolate;
  background: transparent;
  border-bottom: 1px solid ${token.line}; padding: 14px 16px 10px 72px;
  transition: background .2s ease;

  > *:not([data-art]) { position: relative; z-index: 1; }
  [data-art] { transition: transform .5s ease, opacity .5s ease; }
  &:hover { background: rgba(255,255,255,.02); }
  &.quote { padding: 14px 16px 10px 72px; }
  /* Unggulan: full-bleed tanpa kotak inset. Di feed ia sudah selebar viewport
     lewat Masonry; di detail PageMain yang memberi margin negatifnya. */
  &.featured { padding: 14px 16px 10px; margin: 0; background: transparent; }
  &.featured [data-avatar] { position: static; }
  &.featured small { color: ${token.inkFaint}; }
  @media (prefers-reduced-motion: reduce) { &, [data-art] { transition: none; } &:hover { transform: none; } }
`
const CardArtWrap = styled.div`position: absolute; top: -34px; right: -34px; width: 205px; height: 205px;
  z-index: 0; pointer-events: none; opacity: .52;
  &.flip { right: auto; left: -34px; transform: scaleX(-1); }
  article:hover &.flip { transform: scaleX(-1) translate(-6px, 6px) scale(1.06) rotate(-2deg); }
  .featured & { opacity: .8; }`
const GhostGlyph = styled.span`position: absolute; right: 14px; bottom: 58px; z-index: 0; pointer-events: none;
  font-family: inherit; font-size: 92px; line-height: 1; font-weight: 700;
  color: ${token.ink}; opacity: .06; user-select: none;
  .featured & { color: #FFFFFF; opacity: .1; }`
const Stamp = styled.span`position: absolute; right: 16px; bottom: 68px; z-index: 1; pointer-events: none;
  transform: rotate(var(--stamp-rot, -7deg));
  font-size: 9.5px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase;
  color: var(--cat-ink, ${token.inkSoft}); border: 1.5px solid currentColor; outline: 1px solid currentColor; outline-offset: 2.5px;
  border-radius: 5px; padding: 3px 7px; opacity: .55; mix-blend-mode: multiply;
  .featured & { color: rgba(255,255,255,.65); mix-blend-mode: normal; opacity: .8; }`
const SerialNo = styled.span`font-size: 10.5px; font-weight: 700; letter-spacing: .12em; color: ${token.inkFaint};
  font-variant-numeric: tabular-nums; .featured & { color: rgba(255,255,255,.5); }`
const CardMeta = styled.div`display: flex; align-items: center; flex-wrap: nowrap; gap: 8px; margin-bottom: 6px; min-height: 36px; min-width: 0;
  &.me-meta { flex-wrap: nowrap; gap: 6px; }
  &.me-meta > span:nth-child(2) { flex: 1 1 auto; min-width: 0; }
  &.me-meta .cat-label { margin-left: 0; }
  @media (max-width: 360px) { &.me-meta { gap: 5px; } &.me-meta small { display: none; } }`
const Avatar = styled.span`position: absolute; left: -56px; top: 0; flex: 0 0 36px; flex-shrink: 0; min-width: 36px; width: 36px; height: 36px;
  border-radius: 50%; overflow: hidden; background: ${token.neutralSoft}; line-height: 0;
  svg { display: block; width: 100%; height: 100%; }`
/* Avatar inisial nama: lingkaran bersih, warna tenang deterministik dari
   nama, huruf inisial putih di tengah. Tanpa gambar abstrak. */
const AVATAR_COLORS = ['#37505C', '#5E7A6B', '#8C6D4F', '#6B5B73', '#4A5D8F', '#7A4A4A']
function initialsOf(name: string): string {
  const words = (name || 'Anonim').replace(/^@/, '').trim().split(/\s+/).filter(Boolean)
  const letters = words.slice(0, 2).map((w) => (w.match(/[\p{L}\p{N}]/u)?.[0] || '')).join('')
  return (letters || 'A').toUpperCase()
}
function avatarColor(name: string): string {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (Math.imul(h, 31) + name.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}
function InitialAvatar({ name, size = 36, square = false }: { name: string; size?: number; square?: boolean }) {
  const clean = (name || 'Anonim').trim() || 'Anonim'
  return (
    <span aria-hidden="true" style={{
      flex: 'none', flexShrink: 0, minWidth: size, width: size, height: size, borderRadius: square ? Math.round(size * 0.3) : '50%',
      background: avatarColor(clean), color: '#FFFFFF', display: 'inline-flex',
      alignItems: 'center', justifyContent: 'center', fontWeight: 700,
      fontSize: Math.round(size * (initialsOf(clean).length > 1 ? 0.36 : 0.44)),
      letterSpacing: '.01em', lineHeight: 1, userSelect: 'none',
    }}>{initialsOf(clean)}</span>
  )
}
function UserAvatar({ seed, size = 36 }: { seed: string; size?: number }) {
  // seed berbentuk "alias-id"; inisial dari alias di depan tanda hubung terakhir.
  const name = seed.includes('-') ? seed.slice(0, seed.lastIndexOf('-')) : seed
  return (
    <Avatar data-avatar aria-hidden="true">
      <InitialAvatar name={name || 'Anonim'} size={size} />
    </Avatar>
  )
}
const InlineAvatar = styled.span`flex: 0 0 32px; flex-shrink: 0; min-width: 32px; width: 32px; height: 32px; border-radius: 50%; overflow: hidden;
  background: ${token.neutralSoft}; line-height: 0; display: inline-flex;
  svg { display: block; width: 100%; height: 100%; }`
function CommentAvatar({ seed }: { seed: string }) {
  return (
    <InlineAvatar aria-hidden="true">
      <InitialAvatar name={(seed.includes('-') ? seed.slice(0, seed.lastIndexOf('-')) : seed) || 'Anonim'} size={32} />
    </InlineAvatar>
  )
}
const Who = styled.span`flex: 1 1 auto; display: flex; align-items: baseline; gap: 7px; min-width: 0; line-height: 1.3;
  strong { flex: 0 1 auto; min-width: 0; font-size: 15px; font-weight: 650; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  small { flex: 0 1 auto; min-width: 0; font-size: 14px; color: ${token.inkFaint}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }`
/* Label kategori gaya Threads: teks abu ringkas berikon kecil, sejajar kolom
   konten dengan jarak napas dari alias/avatar dan teks di bawahnya. Di kartu
   unggulan avatar sebaris, jadi baris kedua digeser selebar avatar + celah
   agar lurus di bawah nama, bukan mepet di bawah avatar. */
/* Pill kategori kecil di kanan baris nama/waktu, gaya Threads: tidak pernah
   turun jadi baris sendiri menggantung. */
const CategoryLabel = styled.span`flex: none; margin-left: auto; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px;
  font-size: 11.5px; font-weight: 600; line-height: 1; color: ${token.inkSoft};
  border: 1px solid ${token.line}; border-radius: 999px; padding: 4px 8px; background: none;
  svg { color: ${token.inkFaint}; flex: none; }`
const FeaturedBadge = styled.span`display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 600;
  color: ${token.inkFaint}; margin-bottom: 6px;`
const SeedLabel = styled.span`font-size: 13px; font-weight: 500; color: ${token.inkFaint}; background: none;`
const TimeLabel = styled.span`font-size: 12px; color: ${token.inkFaint}; white-space: nowrap;`
const CardText = styled.p`margin: 0 0 10px; font-size: 15.5px; font-weight: 450; line-height: 1.55; letter-spacing: -.004em; overflow-wrap: anywhere; cursor: pointer;
  .quote & { font-size: 17px; font-weight: 550; line-height: 1.5; }
  .featured & { font-size: 16.5px; font-weight: 550; line-height: 1.52; }`
const Alias = styled.p`margin: 0 0 12px; font-size: 13px; font-weight: 700; color: ${token.inkSoft};`
/* Baris aksi satu baseline: semua tombol tinggi sama 36px, ikon block
   (tanpa ruang descender inline), angka line-height 1 sejajar tengah ikon. */
const CardActions = styled.div`display: flex; align-items: center; flex-wrap: nowrap; gap: 14px;
  @media (max-width: 380px) { gap: 8px; }
  margin: 2px 0 0 -4px; padding: 2px 0 0;
  > *, > div { display: inline-flex; align-items: center; height: 36px; }
  svg { display: block; flex: none; }
  .action-count { display: inline-flex; align-items: center; height: 20px; line-height: 1;
    font-size: 13px; font-weight: 500; font-variant-numeric: tabular-nums; }
  .featured & { border-top-color: rgba(255,255,255,.12); }`
const ReactionButton = styled(ToggleButton)`
  display: inline-flex; align-items: center; gap: 6px; border: 0; background: transparent; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  border-radius: 0; padding: 6px 4px; height: 36px; min-height: 36px; box-sizing: border-box; font: inherit; font-weight: 500; font-size: 13px; line-height: 1; color: ${token.inkFaint};
  font-variant-numeric: tabular-nums;
  transition: transform .15s ease, color .15s ease;
  svg { fill: none; stroke: ${token.ink}; transition: transform .18s cubic-bezier(.34,1.56,.64,1); }
  &[data-hovered] { background: transparent; color: ${token.inkSoft}; }
  &[data-pressed] { transform: scale(.92); }
  &[data-pressed] svg { transform: scale(1.22); }
  &[data-selected] { background: transparent; color: ${token.ink}; font-weight: 650; }
  &[data-selected] svg { animation: unsaid-heart-pulse .38s cubic-bezier(.34,1.56,.64,1); }
  &.hati[data-selected] svg { fill: #FF3040; stroke: #FF3040; }
  &.api[data-selected] svg { fill: #FF7A1A; stroke: #FF7A1A; }
  &.tertawa[data-selected] svg { fill: none; stroke: ${token.ink}; stroke-width: 2.1; }
  @keyframes unsaid-heart-pulse { 0% { transform: scale(.6); } 55% { transform: scale(1.3); } 100% { transform: scale(1); } }
  @media (prefers-reduced-motion: reduce) { svg { transition: none; } &[data-selected] svg { animation: none; } }
  &[data-focus-visible] { outline: 2px solid rgba(255,255,255,.45); outline-offset: 2px; border-radius: 8px; }
  .rx-icon { flex: none; width: 20px; height: 20px; display: inline-flex; align-items: center; justify-content: center;
    svg { display: block; } }
  .rx-count { display: inline-flex; align-items: center; height: 20px; min-width: 1ch; text-align: left;
    line-height: 1; font-variant-numeric: tabular-nums; }
`
const MenuPopover = styled(Popover)`
  background: ${token.surfaceRaised}; border: 1px solid ${token.lineStrong}; border-radius: 16px;
  box-shadow: ${shadowPop}; padding: 6px; min-width: 208px; outline: none; z-index: 55;
  &[data-entering] { animation: unsaid-pop-in .16s ease-out; }
  &[data-exiting] { animation: unsaid-pop-out .12s ease-in; }
  @keyframes unsaid-pop-in { from { opacity: 0; transform: translateY(-4px) scale(.985); } to { opacity: 1; transform: none; } }
  @keyframes unsaid-pop-out { from { opacity: 1; } to { opacity: 0; transform: translateY(-3px) scale(.99); } }
  @media (prefers-reduced-motion: reduce) { &[data-entering], &[data-exiting] { animation: none; } }
`
const MenuList = styled(Menu)`outline: none; display: flex; flex-direction: column;`
const MenuEntry = styled(MenuItem)`
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px;
  font-size: 14px; font-weight: 600; color: ${token.ink}; cursor: pointer; outline: none;
  svg { color: ${token.inkFaint}; flex: none; }
  &[data-focused] { background: ${token.neutralSoft}; }
  &[data-disabled] { color: ${token.inkFaint}; cursor: default; }
  &.danger { color: ${token.danger}; }
  &.danger svg { color: ${token.danger}; }
  &.danger[data-focused] { background: ${token.dangerSoft}; }
`
type ActionMenuItem = { id: string; label: string; Icon: typeof Flag; danger?: boolean; disabled?: boolean; onAction: () => void }
function ActionMenu({ label, items, onOpen }: { label: string; items: ActionMenuItem[]; onOpen?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <span style={{ marginLeft: 'auto', display: 'inline-flex' }}>
      <IconButton aria-label={label} aria-haspopup="dialog" onPress={() => { onOpen?.(); setOpen(true) }}>
        <MoreHorizontal size={20} strokeWidth={1.8} />
      </IconButton>
      <BottomSheet open={open} onOpenChange={setOpen} label={label} snapPoints={[0.42, 0.75]}>
        <Sheet style={{ gap: 0, paddingBottom: 4 }}>
          <SheetHead><h3>{label}</h3></SheetHead>
          {items.map(({ id, label: itemLabel, Icon, danger, disabled, onAction }) => (
            <SheetRow key={id} isDisabled={disabled} className={danger ? 'danger' : ''}
              onPress={() => { setOpen(false); onAction() }}>
              <Icon size={21} strokeWidth={1.8} aria-hidden="true" />{itemLabel}
            </SheetRow>
          ))}
        </Sheet>
      </BottomSheet>
    </span>
  )
}
const TokenChip = styled(Button)`
  border: 0; background: transparent; color: #0095F6; font: inherit; font-weight: 600;
  border-radius: 6px; padding: 0 1px; cursor: pointer; -webkit-tap-highlight-color: transparent;
  &[data-hovered] { text-decoration: underline; }
  &[data-pressed] { opacity: .65; }
  &[data-focus-visible] { outline: 2px solid rgba(0,149,246,.55); outline-offset: 1px; }
`
/* Komentar gaya Threads: avatar inisial 32px, garis thread vertikal
   menghubungkan komentar, header satu baris, aksi ringkas, jarak napas. */
const Comments = styled.div`margin-top: 6px; display: flex; flex-direction: column;`
const CommentBox = styled.div`
  padding: 14px 0 6px; display: flex; gap: 12px; position: relative;
  &:first-child { border-top: 1px solid ${token.line}; }
  &:not(:last-child)::after { content: ''; position: absolute; left: 15px; top: 52px; bottom: -8px;
    width: 2px; border-radius: 999px; background: ${token.line}; }
  > span { flex-shrink: 0; position: relative; z-index: 1; }
  > div { flex: 1; min-width: 0; }
  &.reply { margin-left: 44px; padding-top: 10px; }
  &.reply:not(:last-child)::after { left: 15px; }
  .comment-head { display: flex; align-items: baseline; gap: 7px; min-width: 0; line-height: 1.35; }
  .comment-head strong { flex: 0 1 auto; min-width: 0; font-size: 14.5px; font-weight: 650;
    letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .comment-head span { flex: none; font-size: 13px; color: ${token.inkFaint}; white-space: nowrap; }
  p { margin: 3px 0 0; font-size: 15px; line-height: 1.55; overflow-wrap: anywhere; color: ${token.ink}; }
`
const CommentActions = styled.div`display: flex; align-items: center; gap: 20px; margin: 6px 0 0 -4px;
  > * { height: 32px; } svg { display: block; flex: none; }`
const CommentActionButton = styled(Button)`
  display: inline-flex; align-items: center; gap: 5px; border: 0; background: transparent;
  padding: 5px 4px; height: 32px; min-height: 32px; box-sizing: border-box; cursor: pointer; -webkit-tap-highlight-color: transparent;
  font: inherit; font-size: 12.5px; font-weight: 600; line-height: 1; color: ${token.inkFaint};
  font-variant-numeric: tabular-nums;
  svg { display: block; stroke: ${token.ink}; flex: none; transition: transform .18s cubic-bezier(.34,1.56,.64,1); }
  &.liked { color: ${token.ink}; }
  &.liked svg { fill: #FF3040; stroke: #FF3040; }
  &[data-pressed] svg { transform: scale(1.25); }
  &[data-disabled] { opacity: .5; cursor: default; }
  &[data-focus-visible] { outline: 2px solid rgba(255,255,255,.45); outline-offset: 2px; border-radius: 8px; }
`
const CommentForm = styled.div`display: flex; gap: 10px; align-items: center; position: sticky; bottom: calc(72px + env(safe-area-inset-bottom)); z-index: 5; background: ${token.paper}; padding: 12px 0; margin-top: 12px;
  &.detail { bottom: calc(8px + env(safe-area-inset-bottom)); }
  > div { flex: 1; }`
/* Composer balasan gaya Threads: bar lengket bawah, avatar + pill input +
   kirim ikon. Nama samaran satu baris kecil di atas pill, tidak mendominasi. */
const ReplyBar = styled.div`
  position: sticky; bottom: calc(64px + env(safe-area-inset-bottom)); z-index: 30;
  margin: 16px -16px -12px -72px; padding: 12px 16px 12px;
  &.featured { margin-left: -16px; }
  background: rgba(16,16,16,.94); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid ${token.line};
  &.detail { position: fixed; left: 0; right: 0; bottom: 0; margin: 0; z-index: 44;
    padding: 8px 0 calc(10px + env(safe-area-inset-bottom)); }
  .reply-inner { max-width: 640px; margin: 0 auto; padding: 0 16px; }
  &.detail .reply-inner { padding: 0 16px; }
  &:not(.detail) .reply-inner { padding: 0; }
  .reply-alias { display: flex; align-items: center; flex-wrap: nowrap; gap: 6px; margin: 0 0 10px 38px;
    font-size: 12px; color: ${token.inkFaint}; font-weight: 550; min-width: 0; }
  .reply-alias > span { flex: none; }
  .reply-alias > div { flex: 1 1 auto; min-width: 0; }
  .reply-alias input { width: 100%; min-width: 0; border: 0; background: transparent; box-shadow: none;
    padding: 2px 0; border-radius: 0; font-size: 12.5px; font-weight: 650; color: ${token.inkSoft};
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .reply-alias input[data-focused] { background: transparent; box-shadow: none; border-color: transparent; color: ${token.ink}; }
  .replying { flex: none; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;
    border: 1px solid ${token.line}; border-radius: 999px; padding: 3px 4px 3px 10px;
    font-size: 12px; font-weight: 600; color: ${token.inkSoft}; }
  .replying button { flex: none; display: inline-flex; align-items: center; gap: 3px; white-space: nowrap;
    border: 0; border-radius: 999px; padding: 3px 8px; cursor: pointer; font: inherit;
    font-size: 12px; font-weight: 700; color: ${token.danger}; background: ${token.dangerSoft};
    -webkit-tap-highlight-color: transparent; }
  .reply-row { display: flex; align-items: center; gap: 10px; }
  .reply-field { flex: 1; min-width: 0; }
  .reply-field input { border-radius: 999px; padding: 10px 16px; font-size: 15px; min-height: 42px; }
`
const SendButton = styled(Button)`
  flex: none; width: 38px; height: 38px; border-radius: 50%; border: 0; cursor: pointer;
  background: transparent; color: #0095F6; -webkit-tap-highlight-color: transparent;
  display: inline-flex; align-items: center; justify-content: center;
  transition: transform .15s ease, opacity .15s ease;
  &[data-hovered] { background: ${token.neutralSoft}; }
  &[data-pressed] { transform: scale(.9); }
  &[data-disabled] { color: ${token.inkFaint}; opacity: .45; cursor: default; }
  &[data-focus-visible] { outline: 2px solid rgba(0,149,246,.55); outline-offset: 2px; }
`
const Empty = styled.div`
  text-align: center; padding: 52px 22px; margin: 0 -16px;
  border-top: 1px solid ${token.line}; border-bottom: 1px solid ${token.line};
  background: transparent;
  color: ${token.inkSoft}; display: flex; flex-direction: column; align-items: center; gap: 16px;
  p { margin: 0; max-width: 380px; line-height: 1.65; }
  strong { color: ${token.ink}; font-size: 17px; letter-spacing: -.01em; }
`
const EmptyIcon = styled.span`width: 58px; height: 58px; border-radius: 50%; background: ${token.neutralSoft};
  i { width: 100%; height: 100%; border-radius: 50%; background: transparent; color: ${token.inkSoft};
      display: flex; align-items: center; justify-content: center; font-style: normal; }`
const Footer = styled.footer`margin: 32px -16px 0; padding: 20px 16px 0; border-top: 1px solid ${token.line};
  color: ${token.inkFaint}; font-size: 13px; line-height: 1.7; max-width: 640px;
  a { color: ${token.accentDark}; font-weight: 700; }`
const BottomNav = styled.nav`
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 45;
  background: ${token.surface}; border-top: 1px solid ${token.line};
  padding-bottom: env(safe-area-inset-bottom);
  > div { max-width: 560px; margin: 0 auto; display: flex; align-items: stretch;
    justify-content: space-around; padding: 2px 8px 4px; }
`
const NavGroup = styled(ToggleButtonGroup)`display: contents;`
const NavButton = styled(ToggleButton)`
  flex: 1; border: 0; background: none; cursor: pointer; font: inherit;
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  font-size: 11px; font-weight: 700; color: ${token.inkFaint}; padding: 10px 4px 8px; min-height: 56px;
  &[data-selected] { color: ${token.accentDark}; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: -3px; }
`
const NavLink = styled(Link)`
  flex: 1; text-decoration: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  font-size: 0; color: ${token.inkFaint};
  padding: 4px 2px 3px; min-height: 44px; position: relative; border-radius: 10px;
  transition: color .15s ease, transform .15s ease;
  svg { transition: transform .2s cubic-bezier(.34,1.56,.64,1); }
  &:hover { color: ${token.inkSoft}; }
  &:active { transform: scale(.93); }
  &.active svg { transform: scale(1.12); }
  &.active { color: ${token.ink}; font-weight: 750; }
  &.active { color: ${token.ink}; }
  &:focus-visible { outline: 3px solid rgba(255,255,255,.4); outline-offset: -3px; }
  @media (prefers-reduced-motion: reduce) { transition: none; }
`
const WriteLink = styled(Link)`
  flex: none; align-self: center; width: 56px; height: 32px; margin: 0 6px; border-radius: 10px;
  background: ${token.neutralSoft}; color: ${token.inkFaint}; text-decoration: none;
  display: flex; align-items: center; justify-content: center;
  transition: filter .15s ease, transform .15s ease;
  &:hover { filter: brightness(1.05); }
  &:active { transform: scale(.96); }
  &.active { color: ${token.ink}; background: ${token.line}; }
  &:focus-visible { outline: 3px solid rgba(255,255,255,.45); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { transition: none; }
`
const LinkButton = styled(Link)`
  display: inline-flex; align-items: center; justify-content: center; gap: 7px; text-decoration: none;
  border: 1px solid ${token.lineStrong}; border-radius: 999px; padding: 6px 14px; min-height: 34px;
  background: ${token.neutralSoft}; color: ${token.ink}; font-weight: 650; font-size: 14px; white-space: nowrap;
  &:hover { background: ${token.line}; }
  &:focus-visible { outline: 3px solid rgba(255,255,255,.45); outline-offset: 2px; }
`
const WriteButton = styled(Button)`
  flex: none; width: 52px; height: 52px; margin: 4px 8px; border-radius: 18px;
  border: 1px solid ${token.lineStrong}; background: ${token.neutralSoft}; color: ${token.ink}; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.45); outline-offset: 2px; }
`
const Sheet = styled.div`padding: 0 20px 4px;
  display: flex; flex-direction: column; gap: 16px;`
const SheetHead = styled.div`position: relative; display: flex; align-items: center; justify-content: center;
  min-height: 40px; margin: 0 -20px; padding: 4px 20px 12px; border-bottom: 1px solid ${token.line};
  h3 { font-size: 16px; font-weight: 700; letter-spacing: -.015em; margin: 0; text-align: center; max-width: 100%; padding: 0 36px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  > button { position: absolute; right: 12px; top: 50%; transform: translateY(-62%); }`
const SheetRow = styled(Button)`
  display: flex; align-items: center; gap: 14px; width: calc(100% + 40px); margin: 0 -20px;
  padding: 15px 20px; min-height: 54px; border: 0; background: transparent; cursor: pointer;
  font: inherit; font-size: 15px; font-weight: 550; color: ${token.ink}; text-align: left;
  -webkit-tap-highlight-color: transparent;
  & + & { border-top: 1px solid ${token.line}; }
  svg { flex: none; }
  &.danger { color: ${token.danger}; }
  &[data-hovered] { background: rgba(255,255,255,.04); }
  &[data-pressed] { background: rgba(255,255,255,.07); }
  &[data-disabled] { opacity: .45; cursor: default; }
  &[data-focus-visible] { outline: 2px solid rgba(255,255,255,.45); outline-offset: -2px; }
`
const Preview = styled.div`
  position: relative; overflow: hidden; margin: 0 -16px;
  background: ${token.surfaceRaised};
  border-top: 1px solid ${token.line}; border-bottom: 1px solid ${token.line}; padding: 20px 16px;
  &::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: var(--card-color, ${token.lineStrong}); }
  p { margin: 6px 0 10px; font-size: 17px; font-weight: 600; line-height: 1.6; overflow-wrap: anywhere; }
  small { font-size: 13px; font-weight: 600; color: ${token.inkSoft}; }
`
const Note = styled.p`margin: 0; font-size: 12.5px; color: ${token.inkFaint}; line-height: 1.6;`
/* Alasan moderasi: kotak ringkas terpisah, tidak menempel teks/tombol. */
const ModerationNote = styled.p`margin: 4px 0 16px; padding: 12px 14px; border-radius: 14px;
  background: ${token.neutralSoft}; border: 1px solid ${token.line};
  font-size: 13px; line-height: 1.65; color: ${token.inkSoft};
  strong { color: ${token.ink}; font-weight: 650; }`
const ErrorBox = styled.p`margin: 0; background: ${token.dangerSoft}; border: 1px solid #5A2A26; color: ${token.danger}; border-radius: 14px; padding: 11px 14px; font-size: 13.5px; font-weight: 600; line-height: 1.55;`
const SuggestList = styled.div`display: flex; flex-direction: column; border: 1px solid ${token.lineStrong}; border-radius: 16px; overflow: hidden; background: ${token.surfaceRaised}; box-shadow: ${shadowPop};`
const SuggestItem = styled(Button)`
  display: flex; justify-content: space-between; gap: 12px; text-align: left; border: 0; cursor: pointer;
  background: none; padding: 11px 14px; font: inherit; color: ${token.ink};
  & + & { border-top: 1px solid ${token.line}; }
  &[data-hovered] { background: ${token.accentSoft}; }
  small { color: ${token.inkFaint}; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: -3px; }
`
const Swatches = styled(ToggleButtonGroup)`display: flex; gap: 10px; flex-wrap: wrap;`
const Swatch = styled(ToggleButton)`
  width: 38px; height: 38px; border-radius: 50%; cursor: pointer;
  border: 1px solid ${token.lineStrong};
  &[data-selected] { outline: 2.5px solid ${token.accent}; outline-offset: 2px; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.45); outline-offset: 2px; }
`
const Toast = styled.div`
  position: fixed; left: 18px; right: 18px; margin: 0 auto; width: fit-content; z-index: 60;
  bottom: calc(78px + env(safe-area-inset-bottom)); max-width: calc(100vw - 36px);
  background: ${token.surfaceRaised}; border: 1px solid ${token.lineStrong}; color: ${token.ink}; font-weight: 650; font-size: 14px;
  padding: 12px 18px; border-radius: 999px; text-align: center; line-height: 1.5; box-shadow: ${shadowPop};
`
const PageMain = styled.main`width: 100%; max-width: 640px; margin: 0 auto; padding: 20px 16px 96px;
  /* Kartu feed di halaman detail & Pengakuan Saya: hairline edge-to-edge. */
  > article, > div > article.featured { margin-left: -16px; margin-right: -16px; }
  @media (min-width: 700px) { border-left: 1px solid ${token.line}; border-right: 1px solid ${token.line}; min-height: 100dvh; }`
/* Bar atas halaman detail/explore: tombol kembali bulat + judul kecil, ala aplikasi sosial. */
const PageTopBar = styled.div`display: flex; align-items: center; gap: 12px;
  position: sticky; top: 0; z-index: 40; margin: -20px -16px 16px; padding: 7px 16px;
  background: rgba(16,16,16,.92); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid ${token.line};
  h2 { margin: 0; font-size: 16px; font-weight: 700; letter-spacing: -.015em; }
  p { margin: 1px 0 0; font-size: 12.5px; color: ${token.inkFaint}; font-weight: 600; }`
const BackButton = styled(Button)`
  flex: none; width: 36px; height: 36px; border-radius: 50%; cursor: pointer;
  border: 0; background: transparent; color: ${token.ink}; -webkit-tap-highlight-color: transparent;
  display: inline-flex; align-items: center; justify-content: center;
  &[data-hovered] { border-color: ${token.lineStrong}; }
  &[data-pressed] { background: ${token.neutralSoft}; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 2px; }
`
/* Aksi sekunder detail: ikon garis sebaris gaya Threads, bukan pill besar. */
const DetailActions = styled.div`display: flex; align-items: center; gap: 22px;
  margin: 2px -16px 0; padding: 8px 16px; border-bottom: 1px solid ${token.line};
  > * { height: 36px; } svg { display: block; flex: none; }`
const DetailActionButton = styled(Button)`
  display: inline-flex; align-items: center; gap: 7px; border: 0; background: transparent;
  padding: 6px 0; height: 36px; min-height: 36px; box-sizing: border-box; cursor: pointer; -webkit-tap-highlight-color: transparent;
  font: inherit; font-size: 13.5px; font-weight: 600; line-height: 1; color: ${token.ink};
  svg { display: block; stroke: ${token.ink}; flex: none; }
  transition: transform .15s ease, opacity .15s ease;
  &[data-hovered] { opacity: .75; }
  &[data-pressed] { transform: scale(.94); }
  &[data-focus-visible] { outline: 2px solid rgba(255,255,255,.45); outline-offset: 2px; border-radius: 8px; }
`
const ExploreWrap = styled.div`display: flex; flex-direction: column; gap: 18px;`
const ExploreCard = styled.article`
  background: ${token.surfaceRaised}; margin: 0 -16px;
  border-top: 1px solid ${token.line}; border-bottom: 1px solid ${token.line};
  padding: 26px 16px 22px; min-height: 300px; display: flex; flex-direction: column;
`
const ExploreText = styled.p`margin: 18px 0 0; flex: 1; display: flex; align-items: center;
  font-size: clamp(21px, 5.8vw, 26px);
  font-weight: 600; line-height: 1.5; letter-spacing: -.01em; overflow-wrap: anywhere;`
const ExploreFoot = styled.div`[data-avatar] { position: static; } margin-top: 22px; padding-top: 16px; border-top: 1px solid ${token.line};
  display: flex; align-items: center; gap: 10px; flex-wrap: nowrap; min-width: 0;
  > span { flex: 1; min-width: 0; }
  strong { display: block; font-size: 14px; font-weight: 750; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  small { font-size: 12.5px; color: ${token.inkFaint}; font-weight: 600; }`
const ExploreActions = styled.div`display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 10px; align-items: stretch;
  > button { min-height: 50px; }
  @media (max-width: 420px) { grid-template-columns: 1fr 1fr; > button:first-child { grid-column: 1 / -1; } }`
/* Profil gaya Threads: nama besar kiri, avatar kanan, statistik, tab teks. */
const ProfileHead = styled.div`display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
  > div { flex: 1; min-width: 0; }
  h2 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -.025em; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .alias { margin: 2px 0 0; font-size: 14.5px; color: ${token.ink}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bio { margin: 10px 0 0; font-size: 14.5px; line-height: 1.55; color: ${token.ink}; max-width: 420px; }
  .stats { margin: 10px 0 0; font-size: 13.5px; color: ${token.inkFaint}; }
  .stats strong { color: ${token.ink}; font-weight: 700; }`
const ProfileAvatar = styled.span`flex: none; width: 64px; height: 64px; border-radius: 50%; overflow: hidden;
  background: ${token.neutralSoft}; line-height: 0;
  svg { display: block; width: 100%; height: 100%; }`
const ProfileActions = styled.div`display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; margin: 16px 0 4px;
  > a, > button { min-width: 0; height: 40px; min-height: 40px; padding: 0 10px; border-radius: 10px;
    font-size: 13.5px; line-height: 1; white-space: nowrap; }
  > a svg, > button svg { flex: none; }`
const ProfileTabs = styled.div`display: flex; margin: 14px -16px 0; border-bottom: 1px solid ${token.line};`
const ProfileTab = styled(Button)`
  flex: 1; border: 0; background: transparent; cursor: pointer; position: relative;
  padding: 10px 4px 9px; font: inherit; font-size: 14px; font-weight: 550; color: ${token.inkFaint};
  -webkit-tap-highlight-color: transparent; white-space: nowrap;
  &.active { color: ${token.ink}; font-weight: 700; }
  &.active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: ${token.ink}; }
  .badge { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px;
    padding: 0 5px; margin-left: 5px; border-radius: 999px; background: #FF3040; color: #FFF;
    font-size: 11px; font-weight: 750; vertical-align: 2px; }
  &[data-pressed] { opacity: .65; }
  &[data-focus-visible] { outline: 2px solid rgba(255,255,255,.45); outline-offset: -2px; }
`
const MediaGrid = styled.div`display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; margin: 2px -16px 0;`
const MediaTile = styled(Button)`
  aspect-ratio: 1; border: 0; cursor: pointer; text-align: left; overflow: hidden;
  background: ${token.surfaceRaised}; color: ${token.ink}; padding: 12px;
  font: inherit; font-size: 12.5px; font-weight: 600; line-height: 1.5;
  display: flex; flex-direction: column; gap: 6px; -webkit-tap-highlight-color: transparent;
  span { display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; flex: 1; }
  small { color: ${token.inkFaint}; font-size: 11px; font-weight: 600; }
  &[data-pressed] { opacity: .75; }
  &[data-focus-visible] { outline: 2px solid rgba(255,255,255,.45); outline-offset: -2px; }
`
const Panel = styled.section`background: transparent; margin: 0 -16px 20px; padding: 4px 16px;
  border-top: 1px solid ${token.line}; border-bottom: 1px solid ${token.line}; line-height: 1.7; font-size: 14.5px;
  p { margin: 0 0 12px; } p:last-child { margin-bottom: 0; }
  code { display: inline-block; max-width: 100%; background: ${token.neutralSoft}; border: 1px solid ${token.line}; padding: 2px 8px; border-radius: 8px; font-size: 13px; overflow-wrap: anywhere; word-break: break-all; vertical-align: bottom; }`
const StatusBadge = styled.span`flex: none; white-space: nowrap; font-size: 11px; font-weight: 800; line-height: 1; padding: 5px 9px; border-radius: 999px; background: #16281C; color: #7BD88F;
  &.tahan { background: #2B2410; color: #E3C565; } &.tolak { background: ${token.dangerSoft}; color: ${token.danger}; }`
const CampusGrid = styled.div`display: grid; grid-template-columns: 1fr; gap: 0; margin: 20px -16px 0;
  @media (min-width: 640px) { grid-template-columns: 1fr 1fr; gap: 12px; margin-left: 0; margin-right: 0; }`
const CampusCard = styled(Button)`
  text-align: left; background: transparent; border: 0; border-bottom: 1px solid ${token.line}; border-radius: 0;
  padding: 16px; display: flex; flex-direction: column; gap: 5px; color: ${token.ink}; font: inherit; cursor: pointer;
  @media (min-width: 640px) { background: ${token.surfaceRaised}; border: 1px solid ${token.line}; border-radius: 18px; padding: 18px; }
  transition: box-shadow .22s ease, transform .22s ease;
  &[data-hovered] { border-color: ${token.lineStrong}; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.45); outline-offset: 2px; }
  strong { max-width: 100%; overflow-wrap: anywhere; line-height: 1.35; }
  small { color: ${token.inkFaint}; overflow-wrap: anywhere; } span { font-size: 12px; font-weight: 800; color: ${token.inkSoft}; }
`
const CampusTop = styled.span`display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; width: 100%;
  > svg { color: ${token.inkFaint}; flex: none; margin-top: 4px; }`
const Monogram = styled.i`flex: none; width: 48px; height: 48px; border-radius: 14px; font-style: normal;
  display: inline-flex; overflow: hidden; line-height: 0;
  background: ${token.neutralSoft}; margin-bottom: 8px;
  svg { display: block; width: 100%; height: 100%; }
  &.logo { background: #FFFFFF; padding: 5px; box-sizing: border-box; }
  img { display: block; width: 100%; height: 100%; object-fit: contain; }`
/* Logo kampus dari berkas logo/emblem Wikimedia tiap kampus (logoSource di
   campuses.json); tanpa logo terbuka atau gagal muat -> avatar library. */
function CampusLogo({ name, logo }: { name: string; logo?: string }) {
  const [failed, setFailed] = useState(false)
  if (logo && !failed) {
    return (
      <Monogram className="logo" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" loading="lazy" onError={() => setFailed(true)} />
      </Monogram>
    )
  }
  return (
    <Monogram aria-hidden="true">
      <InitialAvatar name={name} size={48} square />
    </Monogram>
  )
}
const CountPill = styled.span`align-self: flex-start; background: ${token.neutralSoft}; color: ${token.inkSoft}; border-radius: 999px; padding: 4px 10px; margin-top: 6px;`
const RuleRow = styled.div`display: flex; gap: 14px; padding: 16px 0; border-top: 1px solid ${token.line};
  &:first-of-type { border-top: 0; padding-top: 4px; }
  p { margin: 0; }`
const RuleIcon = styled.span`flex: none; width: 36px; height: 36px; border-radius: 13px;
  background: ${token.neutralSoft}; color: ${token.inkSoft};
  display: inline-flex; align-items: center; justify-content: center;`
const SharePreview = styled.div`
  margin: 0 auto; border-radius: 20px; overflow: hidden; background: ${token.surfaceRaised};
  border: 1px solid ${token.line}; box-shadow: ${shadowPop}; display: flex; align-items: center; justify-content: center;
  &.story { width: min(262px, 72vw); aspect-ratio: 9/16; }
  &.square { width: min(360px, 86vw); aspect-ratio: 1/1; }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
  p { color: ${token.inkFaint}; font-weight: 600; }
`
const FilterNote = styled.div`display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;
  background: transparent; border-top: 1px solid ${token.line}; border-bottom: 1px solid ${token.line};
  padding: 12px 16px; margin: 0 -16px 18px; font-size: 14px;`

function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function seededRandom(seed: number) {
  let a = seed
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Pola generatif deterministik per id pengakuan: cincin, titik, gelombang, atau rasi. SVG ringan. */
function CardArt({ seedText, color, dark }: { seedText: string; color: string; dark?: boolean }) {
  const seed = hashSeed(seedText)
  const rand = seededRandom(seed)
  const pattern = seed % 4
  const gid = `art-${seed.toString(36)}`
  const stroke = dark ? 'rgba(255,255,255,.5)' : color
  let body: React.ReactNode = null
  if (pattern === 0) {
    body = [26, 48, 70, 92].map((r, i) => (
      <circle key={r} cx={150} cy={40} r={r} fill="none" stroke={i === 1 ? `url(#${gid})` : stroke}
        strokeWidth={i === 1 ? 5 : 1.6} strokeDasharray={i === 2 ? '3 7' : undefined} opacity={0.85 - i * 0.16} />
    ))
  } else if (pattern === 1) {
    const dots = []
    for (let row = 0; row < 7; row++) for (let col = 0; col < 7; col++) {
      const d = Math.hypot(col - 6, row)
      dots.push(<circle key={`${row}-${col}`} cx={52 + col * 21} cy={16 + row * 21}
        r={Math.max(1.2, 4.6 - d * 0.55)} fill={d < 2.4 ? `url(#${gid})` : stroke} opacity={Math.max(0.14, 0.75 - d * 0.1)} />)
    }
    body = dots
  } else if (pattern === 2) {
    body = [0, 1, 2, 3].map((i) => (
      <path key={i} d={`M ${8 + i * 6} ${34 + i * 26} C 70 ${-6 + i * 26}, 118 ${74 + i * 26}, 196 ${22 + i * 26}`}
        fill="none" stroke={i === 1 ? `url(#${gid})` : stroke} strokeWidth={i === 1 ? 4.5 : 1.6}
        strokeLinecap="round" opacity={0.8 - i * 0.15} />
    ))
  } else {
    const pts = Array.from({ length: 9 }, () => ({ x: 44 + rand() * 140, y: 8 + rand() * 130, r: 1.6 + rand() * 3.2 }))
    body = <>
      <polyline points={pts.map((pt) => `${pt.x},${pt.y}`).join(' ')} fill="none" stroke={stroke} strokeWidth={1.2} opacity={0.45} />
      {pts.map((pt, i) => <circle key={i} cx={pt.x} cy={pt.y} r={pt.r} fill={i % 3 === 0 ? `url(#${gid})` : stroke} opacity={0.85} />)}
    </>
  }
  return (
    <svg viewBox="0 0 200 200" width="190" height="190" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#FA7E1E" /><stop offset="52%" stopColor="#D62976" /><stop offset="100%" stopColor="#962FBF" />
        </linearGradient>
      </defs>
      {body}
    </svg>
  )
}

/* Waktu ringkas gaya Threads agar header satu baris tidak sesak:
   "baru saja", "5 mnt", "1 jam", "3 hari", lalu tanggal singkat. */
/* Label unggulan ranking: skor/label AI moderasi bila tersedia dan kuat,
   fallback pola reaksi pembaca. Label selalu jelas alasannya di tooltip. */
function featuredLabel(item: Confession): string | null {
  if (item.aiScore !== undefined && item.aiScore >= 75 && item.aiLabel && item.aiLabel !== 'biasa') {
    return `Paling ${item.aiLabel}`
  }
  const { hati, api, tertawa } = item.reactions
  const total = hati + api + tertawa
  if (total >= 20) {
    if (api >= hati && api >= tertawa) return 'Paling pedas'
    if (tertawa >= hati) return 'Paling lucu'
    return 'Paling menyentuh'
  }
  if (total >= 10) return 'Paling terasa'
  return null
}
function compactTime(at: number): string {
  const diff = Date.now() - at
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'baru saja'
  if (minutes < 60) return `${minutes} mnt`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} hari`
  return new Date(at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' })
}
function fullTime(at: number): string {
  return new Date(at).toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB'
}
function CategoryPill({ category }: { category: Category }) {
  const theme = CATEGORY_THEME[category]
  const Icon = theme.Icon
  return <CategoryLabel className="cat-label" title={`Kategori: ${category}`}><Icon size={11} aria-hidden="true" />{category}</CategoryLabel>
}

type ConfirmRequest = {
  title: string; body: string; confirmLabel: string; danger?: boolean
  onConfirm: () => unknown | Promise<unknown>
}
function confirmAction(request: ConfirmRequest) {
  window.dispatchEvent(new CustomEvent('unsaid-confirm', { detail: request }))
}
const DangerButton = styled(Button)`
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: none; width: calc(50% - 5px);
  border: 0; border-radius: 999px; padding: 12px 16px; min-height: 48px; white-space: nowrap;
  background: #D92D20; color: #FFFFFF; font: inherit; font-weight: 700; font-size: 15px; cursor: pointer;
  box-shadow: none;
  &[data-hovered] { filter: brightness(1.06); }
  &[data-disabled] { opacity: .55; cursor: default; }
  &[data-focus-visible] { outline: 3px solid rgba(255,92,92,.4); outline-offset: 2px; }
`
const ConfirmIcon = styled.span`width: 52px; height: 52px; border-radius: 17px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: ${token.accentSoft}; color: ${token.accentDark};
  &.danger { background: ${token.dangerSoft}; color: ${token.danger}; }`
const RelatedCard = styled(Link)`display: block; text-decoration: none; color: inherit;
  background: transparent; border-bottom: 1px solid ${token.line};
  border-radius: 0; padding: 16px; margin: 0 -16px;
  transition: box-shadow .2s ease, transform .2s ease;
  &:hover { background: rgba(255,255,255,.02); }
  p { margin: 10px 0 8px; font-size: 15px; font-weight: 600; line-height: 1.55;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  small { color: ${token.inkFaint}; font-weight: 600; }`
/* Meta detail satu ritme Threads: baris tanggal rata kiri, lalu satu baris
   chip (kategori/kampus) + tag biru sejajar tinggi sama, rata kiri semua.
   Pill kategori di sini tidak boleh mewarisi margin-left:auto dari header
   kartu — itu yang membuatnya melayang acak di tengah. */
const DetailMeta = styled.div`display: grid; gap: 8px; margin: 14px 0 4px;
  .meta-date { display: inline-flex; align-items: center; gap: 6px; min-height: 20px;
    font-size: 13px; line-height: 1.35; font-weight: 500; color: ${token.inkFaint};
    font-variant-numeric: tabular-nums; overflow-wrap: anywhere;
    svg { flex: none; } }
  .meta-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
  .meta-chips .cat-label { margin-left: 0; height: 24px; box-sizing: border-box; padding: 0 9px; font-size: 12px; }
  .meta-chip { display: inline-flex; align-items: center; gap: 5px; height: 24px; box-sizing: border-box;
    padding: 0 9px; border: 1px solid ${token.line}; border-radius: 999px;
    font-size: 12px; font-weight: 600; line-height: 1; color: ${token.inkSoft};
    white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis;
    svg { flex: none; color: ${token.inkFaint}; } }
  .meta-tag { display: inline-flex; align-items: center; height: 24px;
    font-size: 13px; font-weight: 600; line-height: 1; color: #0095F6; white-space: nowrap; }`
const SkeletonCard = styled.div`background: transparent; border-bottom: 1px solid ${token.line};
  padding: 24px 16px; margin: 0 -16px;
  .line { border-radius: 8px; margin-bottom: 12px;
    background: linear-gradient(100deg, ${token.neutralSoft} 40%, ${token.paper} 50%, ${token.neutralSoft} 60%); background-size: 200% 100%;
    animation: unsaid-shimmer 1.4s ease-in-out infinite; }
  @keyframes unsaid-shimmer { from { background-position: 120% 0; } to { background-position: -80% 0; } }
  @media (prefers-reduced-motion: reduce) { .line { animation: none; } }`
/* Skeleton gelap gaya Threads: baris feed datar, hairline edge-to-edge. */
const SkeletonList = styled.div`margin: 0 -16px; min-height: 420px;`
const SkeletonRow = styled.div`display: flex; gap: 12px; padding: 16px; border-bottom: 1px solid ${token.line};
  .avatar { flex: none; width: 36px; height: 36px; border-radius: 50%; }
  .lines { flex: 1; min-width: 0; padding-top: 2px; }
  .line { border-radius: 8px; margin-bottom: 10px;
    background: linear-gradient(100deg, ${token.neutralSoft} 40%, ${token.paper} 50%, ${token.neutralSoft} 60%);
    background-size: 200% 100%; animation: unsaid-shimmer 1.4s ease-in-out infinite; }
  .line:last-child { margin-bottom: 2px; }
  @keyframes unsaid-shimmer { from { background-position: 120% 0; } to { background-position: -80% 0; } }
  @media (prefers-reduced-motion: reduce) { .line { animation: none; } }`
const FetchBar = styled.div`height: 2px; margin: 0 -16px 8px; overflow: hidden; background: ${token.line};
  &::after { content: ''; display: block; height: 100%; width: 38%; background: ${token.inkSoft};
    animation: unsaid-fetch-slide 1.1s ease-in-out infinite; }
  @keyframes unsaid-fetch-slide { from { transform: translateX(-110%); } to { transform: translateX(280%); } }
  @media (prefers-reduced-motion: reduce) { &::after { animation: none; width: 100%; } }`
const SpinIcon = styled(LoaderCircle)`animation: unsaid-spin .8s linear infinite;
  @keyframes unsaid-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { animation: none; }`
const TopLoadingBar = styled.div`position: fixed; top: 0; left: 0; right: 0; height: 2.5px; z-index: 70;
  background: transparent; overflow: hidden; pointer-events: none;
  &::after { content: ''; display: block; height: 100%; width: 40%; border-radius: 999px;
    background: ${token.ink}; animation: unsaid-topbar-slide 1.05s cubic-bezier(.45,.05,.55,.95) infinite; }
  @keyframes unsaid-topbar-slide {
    0% { transform: translateX(-110%); } 55% { transform: translateX(160%); } 100% { transform: translateX(280%); }
  }
  @media (prefers-reduced-motion: reduce) { &::after { animation: none; width: 100%; } }`
/** Indikator loading atas tipis saat pindah halaman / memuat data. */
function RouteLoadingBar({ fetching, pathname }: { fetching: boolean; pathname: string }) {
  const [routeLoading, setRouteLoading] = useState(true)
  useEffect(() => {
    setRouteLoading(true)
    const timer = setTimeout(() => setRouteLoading(false), 650)
    return () => clearTimeout(timer)
  }, [pathname])
  if (!fetching && !routeLoading) return null
  return <TopLoadingBar role="progressbar" aria-label="Memuat" />
}
function FeedSkeleton({ label, rows = 4 }: { label: string; rows?: number }) {
  const widths = [['34%', '92%', '74%'], ['28%', '84%', '58%'], ['38%', '95%', '80%', '46%'], ['30%', '88%', '66%']]
  return (
    <SkeletonList role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonRow key={i} aria-hidden="true" style={{ opacity: 1 - i * 0.16 }}>
          <div className="avatar line" />
          <div className="lines">
            {widths[i % widths.length].map((w, j) => (
              <div key={j} className="line" style={{ width: w, height: j === 0 ? 12 : 15 }} />
            ))}
          </div>
        </SkeletonRow>
      ))}
    </SkeletonList>
  )
}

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
  campus: z.string().max(160).optional(),
  instagramMentions: z.array(z.string().max(30)).max(5),
})
type ComposerValues = z.infer<typeof composerSchema>
type View = 'board' | 'write' | 'me' | 'campuses' | 'campus-detail' | 'detail' | 'explore' | 'rules' | 'about'
const VIEW_PATH: Record<string, string> = { board: '/', write: '/write', me: '/me', campuses: '/campuses', rules: '/rules', about: '/about', explore: '/explore' }

export default function UnsaidBoard({ view = 'board', campusId, postId }: { view?: View; campusId?: string; postId?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const reduceMotion = useReducedMotion()
  const board = useBoard()
  const { ui } = board
  const boardRef = useRef<HTMLElement>(null)
  const categoryTabsRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (categoryTabsRef.current) categoryTabsRef.current.scrollLeft = 0 }, [])
  const sentinelRef = useRef<HTMLDivElement>(null)
  const intersection = useIntersection(sentinelRef as React.RefObject<HTMLElement>, { rootMargin: '240px' })
  const [, copyToClipboard] = useCopyToClipboard()
  const [savedAlias, setSavedAlias] = useLocalStorage('unsaid-alias', '')
  const [savedDraft, setSavedDraft] = useLocalStorage('unsaid-draft', '')
  const [deviceId] = useLocalStorage('unsaid-device-id', '')
  const [notifState, setNotifState] = useState<'idle' | 'aktif' | 'ditolak' | 'belum-dikonfigurasi' | 'tidak-didukung'>('idle')
  const [notifBusy, setNotifBusy] = useState(false)
  const [downloadBusy, setDownloadBusy] = useState(false)
  const [copyBusy, setCopyBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [campusList, setCampusList] = useState<{ id: string; name: string; abbreviation: string; province: string; city: string; group: string }[]>([])
  const [campusQuery, setCampusQuery] = useState('')
  const [detail, setDetail] = useState<Confession | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null)
  const [confirmBusy, setConfirmBusy] = useState(false)
  useEffect(() => {
    const handler = (e: Event) => setConfirm((e as CustomEvent).detail as ConfirmRequest)
    window.addEventListener('unsaid-confirm', handler)
    return () => window.removeEventListener('unsaid-confirm', handler)
  }, [])
  const goView = (v: View) => { router.push(VIEW_PATH[v] || '/') }
  const [explore, setExplore] = useState<Confession | null>(null)
  const randomCard = () => {
    const pool = board.items.filter((i) => !i.seed)
    const list = pool.length ? pool : board.items
    if (list.length) setExplore(list[Math.floor(Math.random() * list.length)])
    if (view !== 'explore') router.push('/explore')
  }
  useEffect(() => {
    if (view === 'explore' && !explore && board.items.length) {
      const pool = board.items.filter((i) => !i.seed)
      const list = pool.length ? pool : board.items
      setExplore(list[Math.floor(Math.random() * list.length)])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, board.items.length])
  useEffect(() => {
    const handler = (e: Event) => {
      const tokenText = (e as CustomEvent).detail as string
      ui.setQuery(tokenText); ui.setFilter('Semua'); ui.setCampusFilter('')
      router.push('/')
      ui.showToast(tokenText.startsWith('#') ? `Menampilkan hashtag ${tokenText}` : `Menampilkan yang menyebut ${tokenText}`)
    }
    window.addEventListener('unsaid-token', handler)
    return () => window.removeEventListener('unsaid-token', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    const legacy = new URLSearchParams(window.location.search).get('post')
    if (legacy && view === 'board') { router.replace(`/confessions/${legacy}`); return }
    if (view !== 'detail' || !postId) return
    const found = board.items.find((i) => i.id === postId)
    if (found) { setDetail(found); setDetailLoading(false); return }
    setDetailLoading(true)
    fetch(`/api/posts/${postId}`).then((r) => r.json())
      .then((d) => { if (d.post) setDetail(d.post) }).catch(() => {})
      .finally(() => setDetailLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, postId, board.items.length])
  useEffect(() => {
    if (view !== 'campus-detail' || !campusId) return
    import('../../data/campuses.json').then((m) => {
      const found = m.default.campuses.find((k: any) => k.id === campusId)
      if (found) ui.setCampusFilter(found.name)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, campusId])
  useEffect(() => {
    if (view === 'board') ui.setCampusFilter('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view])
  useEffect(() => {
    if ((!ui.composerOpen && view !== 'write') || campusList.length > 0) return
    import('../../data/campuses.json').then((m) => setCampusList(m.default.campuses))
  }, [ui.composerOpen, view, campusList.length])
  const campusSuggestions = campusQuery.trim().length >= 2
    ? campusList.filter((k) => `${k.name} ${k.abbreviation} ${k.city} ${k.province}`.toLowerCase().includes(campusQuery.trim().toLowerCase())).slice(0, 6)
    : []

  const form = useForm<ComposerValues>({
    resolver: zodResolver(composerSchema),
    defaultValues: { text: '', category: 'Rahasia', color: CARD_COLORS[0].value, alias: '', campus: '', instagramMentions: [] },
  })
  const watched = form.watch()
  useEffect(() => {
    if (savedDraft) form.setValue('text', savedDraft)
    if (savedAlias) form.setValue('alias', savedAlias)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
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
    form.reset({ text: '', category: values.category, color: values.color, alias: values.alias, campus: '', instagramMentions: [] })
    if (view === 'write') router.push('/'); else setTimeout(() => boardRef.current?.scrollIntoView({ behavior: 'smooth' }), 80)
  }

  const [shareItem, setShareItem] = useState<Confession | null>(null)
  const [shareFormat, setShareFormat] = useState<ShareFormat>('story')
  const [sharePreview, setSharePreview] = useState('')
  const [shareBusy, setShareBusy] = useState(false)
  useEffect(() => {
    if (!shareItem) { setSharePreview(''); return }
    let url = ''
    loadShareImage().then((render) => render(shareItem, shareFormat)).then((blob) => {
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
      const blob = await (await loadShareImage())(shareItem, shareFormat)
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
    if (notifBusy) return
    setNotifBusy(true)
    try {
    const { enableNotifications } = await import('../../infrastructure/firebase-notifications')
    const result = await enableNotifications(deviceId || 'device')
    setNotifState(result)
    ui.showToast(
      result === 'aktif' ? 'Notifikasi Unsaid aktif di perangkat ini.'
        : result === 'ditolak' ? 'Izin notifikasi ditolak. Bisa diubah di pengaturan browser.'
        : result === 'belum-dikonfigurasi' ? 'Notifikasi belum tersedia saat ini.'
        : 'Browser ini belum mendukung notifikasi web.',
    )
    } catch { ui.showToast('Gagal mengaktifkan notifikasi. Coba lagi.') } finally { setNotifBusy(false) }
  }

  const composerInner = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
<Preview style={{ ['--card-color' as string]: watched.color }}>
  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
    <InlineAvatar aria-hidden="true" style={{ width: 36, height: 36 }}>
      <InitialAvatar name={watched.alias.trim() || 'Anonim'} size={36} />
    </InlineAvatar>
    <div style={{ flex: 1, minWidth: 0 }}>
      <small>{watched.alias.trim() || 'Anonim'} · {watched.category}</small>
      <p>{watched.text.trim() ? <RichText text={watched.text.trim()} /> : 'Pengakuanmu akan tampil seperti ini…'}</p>
    </div>
  </div>
</Preview>
<form onSubmit={form.handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
  <Field>
    <FieldLabel>Pengakuan</FieldLabel>
    <ConfessionEditor value={watched.text}
      placeholder="Tulis pengakuanmu… sebut @username atau #topik bila perlu."
      onChange={(text, instagramMentions) => {
        form.setValue('text', text)
        form.setValue('instagramMentions', instagramMentions)
      }} />
  </Field>
  <Note style={{ textAlign: 'right', color: watched.text.length > MAX_CONFESSION_LENGTH ? token.danger : undefined }}>
    {watched.text.length}/{MAX_CONFESSION_LENGTH} · ketik @ untuk mention Instagram/nama samaran, # untuk hashtag
  </Note>
  {(watched.instagramMentions || []).length > 0 && (
    <div>
      <FieldLabel>Mention Instagram</FieldLabel>
      <Row style={{ marginTop: 8 }}>
        {(watched.instagramMentions || []).map((username) => (
          <Chip key={username} isSelected onPress={() => form.setValue('instagramMentions', (watched.instagramMentions || []).filter((u) => u !== username))}>
            @{username} ×
          </Chip>
        ))}
      </Row>
      <Note style={{ marginTop: 6 }}>Akun ini dimention di caption bila pengakuan diposting ke Instagram.</Note>
    </div>
  )}
  <div>
    <FieldLabel>Kategori</FieldLabel>
    <CategoryPicker aria-label="Kategori" selectionMode="single" disallowEmptySelection
      selectedKeys={[watched.category]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k) form.setValue('category', k as Category) }}>
      {CATEGORIES.map((c) => { const Icon = CATEGORY_THEME[c].Icon; return <Chip key={c} id={c}><Icon size={13} aria-hidden="true" />{c}</Chip> })}
    </CategoryPicker>
  </div>
  <div>
    <FieldLabel>Warna aksen</FieldLabel>
    <Swatches aria-label="Warna aksen" selectionMode="single" disallowEmptySelection style={{ marginTop: 8 }}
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
    <TextInput value={campusQuery} placeholder="Ketik nama kampus, mis. Mardira / UGM…"
      onChange={(e) => { setCampusQuery(e.target.value); form.setValue('campus', '') }} />
  </Field>
  {watched.campus && <Note>Terpilih: <strong>{watched.campus}</strong></Note>}
  {campusSuggestions.length > 0 && (
    <SuggestList>
      {campusSuggestions.map((k) => (
        <SuggestItem key={k.id} onPress={() => { form.setValue('campus', k.name); setCampusQuery(k.name) }}>
          <span><strong>{k.name}</strong>{k.abbreviation ? ` (${k.abbreviation})` : ''}</span>
          <small>{k.group} · {k.city}{k.city ? ', ' : ''}{k.province}</small>
        </SuggestItem>
      ))}
    </SuggestList>
  )}
  {(formError || form.formState.errors.text?.message) && (
    <ErrorBox>{formError || form.formState.errors.text?.message}</ErrorBox>
  )}
  <PrimaryButton type="submit" isDisabled={board.submitting} style={{ width: '100%' }}>
    {board.submitting ? <SpinIcon size={16} /> : <Send size={16} />} {board.submitting ? 'Memeriksa moderasi…' : 'Tempel ke Papan'}
  </PrimaryButton>
  <Note style={{ textAlign: 'center' }}>Moderasi AI server-side + filter lokal, batas {MAX_CONFESSION_LENGTH} karakter, jeda 30 detik. Yang meragukan masuk antrean. Draf tersimpan otomatis di perangkat ini.</Note>
  {watched.text.trim() && (
    <QuietButton style={{ alignSelf: 'center', color: token.danger }} onPress={() => confirmAction({
      title: 'Buang draf ini?', body: 'Teks pengakuan yang sedang kamu tulis akan dihapus dari perangkat ini dan tidak bisa dikembalikan.',
      confirmLabel: 'Buang', danger: true,
      onConfirm: () => { form.setValue('text', ''); setSavedDraft(''); ui.showToast('Draf dibuang.') },
    })}><Trash2 size={14} /> Buang draf</QuietButton>
  )}
</form>
    </div>
  )

  return (
    <App data-unsaid-version="threads-fullbleed-4">
      <RouteLoadingBar fetching={board.fetching} pathname={pathname} />
      {view !== 'explore' && view !== 'detail' && <TopBar><Wrap>
        <MastRow>
          <Link href="/" style={{ textDecoration: 'none', color: 'inherit' }}><Brand><i>U</i>Unsaid</Brand></Link>
          <LinkButton href="/write"><PenLine size={15} strokeWidth={1.9} /> Tulis</LinkButton>
        </MastRow>
      </Wrap></TopBar>}

      <motion.div key={pathname} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 0.68, 0.26, 1] }}>
      {(view === 'board' || view === 'campus-detail') && (<>
        {view === 'board' && <Wrap><Hero>
          <HeroGrid>
            <div>
              <Eyebrow>Pengakuan anonim · moderasi ketat</Eyebrow>
              <H1>Tulis yang selama ini cuma kamu <em>simpan sendiri.</em></H1>
              <Lead>Tempel pengakuan atau curhatanmu di papan. Orang lain bisa memberi hati, api, tawa, dan komentar — semuanya tanpa nama.</Lead>
              <HeroActions>
                <PrimaryButton onPress={() => ui.setComposerOpen(true)}><PenLine size={16} strokeWidth={2} /> Tempel Pengakuan</PrimaryButton>
                <GhostButton onPress={() => boardRef.current?.scrollIntoView({ behavior: 'smooth' })}><LayoutList size={16} strokeWidth={2} /> Lihat Papan</GhostButton>
              </HeroActions>
            </div>
            <HeroCards aria-hidden="true">
              <motion.div style={{ position: 'absolute', inset: 0 }} animate={reduceMotion ? undefined : { y: [0, -7, 0] }} transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}>
                <MiniCard className="back">
                  <CategoryPill category="Sekolah/Kampus" />
                  <p>Pura-pura paham materi di kelas, padahal kepala lagi mikir nanti makan apa.</p>
                  <small>Mahasiswa Lelah · 57 tertawa</small>
                </MiniCard>
              </motion.div>
              <motion.div style={{ position: 'absolute', inset: 0 }} animate={reduceMotion ? undefined : { y: [0, 7, 0] }} transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}>
                <MiniCard className="front">
                  <CategoryPill category="Cinta" />
                  <p>Masih nyimpan chat lama dia. Bukan berharap, cuma belum tega menghapusnya.</p>
                  <small>Anonim · 128 hati</small>
                </MiniCard>
              </motion.div>
            </HeroCards>
          </HeroGrid>
          <Stats>
            <span><MessagesSquare size={19} /><strong>{board.totalVisible}</strong>pengakuan di papan</span>
            <span><Heart size={19} /><strong>{board.totalReactions.toLocaleString('id-ID')}</strong>reaksi terkumpul</span>
            <span><ShieldCheck size={19} /><strong>100%</strong>anonim, tanpa daftar</span>
          </Stats>
          <Row style={{ marginTop: 18 }}>
            <QuietButton onPress={turnOnNotifications} isDisabled={notifBusy}>
              {notifBusy ? <SpinIcon size={15} /> : <Bell size={15} />} {notifBusy ? 'Mengaktifkan…' : notifState === 'aktif' ? 'Notifikasi aktif' : 'Aktifkan notifikasi pengakuan baru'}
            </QuietButton>
          </Row>
          
        </Hero></Wrap>}

        <Wrap><Main ref={boardRef}>
          <H2>{view === 'campus-detail' ? (ui.campusFilter || 'Papan Kampus') : 'Papan hari ini'}</H2>
          <Sub>{board.totalVisible} pengakuan · anonim, tanpa daftar.{board.serverConfigured ? '' : ' Pengakuan yang kamu tempel tersimpan di perangkat ini.'}</Sub>
          {board.error && (
            <ErrorBox role="alert" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
              <span>Papan gagal dimuat dari server. Menampilkan data terakhir di perangkat ini.</span>
              <QuietButton isDisabled={board.fetching} onPress={() => board.refetch()}>
                {board.fetching ? <SpinIcon size={14} /> : null} Coba lagi
              </QuietButton>
            </ErrorBox>
          )}

          <Toolbar>
            <SearchBox aria-label="Cari pengakuan" value={ui.query} onChange={ui.setQuery}>
              <Search size={17} />
              <TextInput placeholder="Cari pengakuan…" />
              {ui.query && <IconButton aria-label="Hapus pencarian" onPress={() => ui.setQuery('')}><X size={15} /></IconButton>}
            </SearchBox>
          </Toolbar>
          <FilterRow aria-label="Filter papan">
            <ChipRow ref={categoryTabsRef} aria-label="Kategori" selectionMode="single" disallowEmptySelection
              selectedKeys={[ui.filter]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k) ui.setFilter(k as typeof ui.filter) }}>
              <Chip id="Semua">Semua</Chip>
              {CATEGORIES.map((c) => {
                const Icon = CATEGORY_THEME[c].Icon
                return <Chip key={c} id={c}><Icon size={15} />{c}</Chip>
              })}
            </ChipRow>
            <FilterActions>
              <FilterSheetPill label="Waktu" value={ui.range || 'semua'} defaultValue="semua"
                options={[{ id: 'semua', label: 'Semua waktu', Icon: Clock3 }, { id: 'hari', label: 'Hari ini', Icon: Sun }, { id: 'minggu', label: 'Minggu ini', Icon: CalendarDays }]}
                onChange={(v) => ui.setRange(v === 'semua' ? '' : v as typeof ui.range)} />
              <FilterSheetPill label="Urutkan" value={ui.sort} defaultValue="terbaru"
                options={[{ id: 'terbaru', label: 'Terbaru', Icon: Clock3 }, { id: 'reaksi', label: 'Reaksi terbanyak', Icon: Heart }, { id: 'terpanas', label: 'Terpanas', Icon: Flame }]}
                onChange={(v) => ui.setSort(v as typeof ui.sort)} />
              <FilterPill onPress={randomCard} aria-label="Jelajah acak satu kartu">
                <Shuffle size={15} aria-hidden="true" /><span className="pill-label">Jelajah</span>
              </FilterPill>
            </FilterActions>
          </FilterRow>
          {ui.campusFilter && (
            <FilterNote>
              <span>Papan campus: <strong>{ui.campusFilter}</strong></span>
              <QuietButton onPress={() => ui.setCampusFilter('')}><X size={14} /> Semua kampus</QuietButton>
            </FilterNote>
          )}

          {board.fetching && !board.loading && <FetchBar aria-hidden="true" />}
          {board.loading && board.visible.length === 0 ? (
            <FeedSkeleton label="Memuat papan pengakuan" />
          ) : board.visible.length === 0 ? (
            <Empty>
              <EmptyIcon aria-hidden="true"><i><SearchX size={26} /></i></EmptyIcon>
              <strong>Belum ada pengakuan yang cocok</strong>
              <p>Coba kata lain, longgarkan filternya, atau tempel pengakuan pertamamu di papan ini.</p>
              <Row style={{ justifyContent: 'center' }}>
                <PrimaryButton onPress={() => ui.setComposerOpen(true)}><PenLine size={16} /> Tulis Pengakuan</PrimaryButton>
                {(ui.query || ui.filter !== 'Semua' || ui.campusFilter || ui.range) && (
                  <GhostButton onPress={() => { ui.setQuery(''); ui.setFilter('Semua'); ui.setCampusFilter(''); ui.setRange('') }}>
                    Reset filter
                  </GhostButton>
                )}
              </Row>
            </Empty>
          ) : (
            <Masonry>
              {board.visible.map((item, index) => (
                <ConfessionCard key={item.id} index={index} item={item} reactedKeys={board.reacted[item.id] || []}
                  onReact={board.react} onReport={board.report} onShare={setShareItem} onComment={board.comment} onLikeComment={board.likeComment} deviceId={board.myDeviceId} showToast={ui.showToast}
                  onDetail={(item) => router.push(`/confessions/${item.id}`)} onCampus={(name) => { ui.setCampusFilter(name); router.push('/') }} />
              ))}
            </Masonry>
          )}
          {board.fetchingMore && <FeedSkeleton label="Memuat pengakuan berikutnya" rows={2} />}
          <div ref={sentinelRef} aria-hidden="true" />
          <Footer>
            Jaga papan tetap aman: jangan tulis nama lengkap, alamat, nomor telepon, atau data pribadi orang lain.
            Kartu yang dilaporkan 3 kali otomatis disembunyikan. <Link href="/rules">Baca aturan papan</Link> · <Link href="/about">Tentang Unsaid</Link>
          </Footer>
        </Main></Wrap>
      </>)}

      {view === 'write' && (
        <PageMain>
          <SectionEyebrow>Pengakuan baru</SectionEyebrow>
          <H2>Tulis Pengakuan</H2>
          <Sub>Tempel pengakuan atau curhatanmu. Moderasi AI menilai sebelum tampil; yang meragukan masuk antrean.</Sub>
          {composerInner}
        </PageMain>
      )}
      {view === 'me' && <MyConfessionsPage deviceId={board.myDeviceId} onShare={setShareItem} showToast={ui.showToast} onReact={board.react} reacted={board.reacted} />}
      {view === 'campuses' && <CampusesPage items={board.items} onPick={(k) => router.push(`/campuses/${k.id}`)} />}
      {view === 'rules' && <InfoPage kind="rules" />}
      {view === 'about' && <InfoPage kind="about" />}
      {view === 'explore' && (
        <PageMain style={{ paddingBottom: 40 }}>
          <PageTopBar style={{ marginBottom: 0 }}>
            <BackButton aria-label="Kembali ke papan" onPress={() => router.push('/')}><ArrowLeft size={19} /></BackButton>
            <div><h2>Jelajah</h2><p>Satu pengakuan sekali tampil</p></div>
          </PageTopBar>
          {explore ? (
            <ExploreWrap>
              <motion.div key={explore.id} initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: 'easeOut' }}>
                <ExploreCard>
                  <div><CategoryPill category={explore.category} /></div>
                  <ExploreText>{explore.text}</ExploreText>
                  <ExploreFoot>
                    <UserAvatar seed={`${explore.alias}-${explore.ownerId || explore.id}`} />
                    <span><strong>{explore.alias}</strong><br />
                      <small title={fullTime(explore.at)}>{compactTime(explore.at)}{explore.campus ? ` · ${explore.campus}` : ''}</small></span>
                  </ExploreFoot>
                  <ExploreReactions key={explore.id} item={explore} reactedKeys={board.reacted[explore.id] || []} onReact={board.react} />
                </ExploreCard>
              </motion.div>
              <ExploreActions>
                <PrimaryButton onPress={randomCard}><Shuffle size={16} /> Berikutnya</PrimaryButton>
                <GhostButton onPress={() => router.push(`/confessions/${explore.id}`)}>Detail</GhostButton>
                <IconButton aria-label="Bagikan" onPress={() => setShareItem(explore)}><span title="Bagikan" style={{ display: 'inline-flex' }}><Share2 size={20} strokeWidth={1.8} /></span></IconButton>
              </ExploreActions>
            </ExploreWrap>
          ) : (
            <SkeletonCard aria-label="Memuat kartu jelajah">
              <div className="line" style={{ width: '30%', height: 14 }} />
              <div className="line" style={{ width: '92%', height: 26 }} />
              <div className="line" style={{ width: '76%', height: 26 }} />
              <div className="line" style={{ width: '48%', height: 26, marginBottom: 0 }} />
            </SkeletonCard>
          )}
        </PageMain>
      )}
      {view === 'detail' && (
        <PageMain style={{ paddingBottom: 176 }}>
          <PageTopBar style={{ marginBottom: 0 }}>
            <BackButton aria-label="Kembali" onPress={() => router.back()}><ArrowLeft size={19} /></BackButton>
            <div><h2>Pengakuan</h2><p>Detail dan komentar</p></div>
          </PageTopBar>
          {detailLoading && !detail ? (
            <SkeletonCard aria-label="Memuat pengakuan">
              <div className="line" style={{ width: '34%', height: 14 }} />
              <div className="line" style={{ width: '94%', height: 24 }} />
              <div className="line" style={{ width: '82%', height: 24 }} />
              <div className="line" style={{ width: '56%', height: 24, marginBottom: 0 }} />
            </SkeletonCard>
          ) : detail ? <>
            <ConfessionCard item={detail} forceVariant="featured" defaultOpen reactedKeys={board.reacted[detail.id] || []}
              onReact={board.react} onReport={board.report} onShare={setShareItem} onComment={board.comment} onLikeComment={board.likeComment} deviceId={board.myDeviceId} showToast={ui.showToast}
              onDetail={() => {}} onCampus={(name) => { ui.setCampusFilter(name); router.push('/') }} />
            <DetailMeta>
              <span className="meta-date"><Clock3 size={14} aria-hidden="true" /> {fullTime(detail.at)}</span>
              <div className="meta-chips">
                <CategoryPill category={detail.category} />
                {detail.campus && <span className="meta-chip" title={detail.campus}><GraduationCap size={12} aria-hidden="true" /> {detail.campus}</span>}
                {[...new Set((detail.instagramMentions || []).map((u) => u.toLowerCase()))].map((username) => (
                  <span className="meta-tag" key={username}>@{username}</span>
                ))}
                {[...new Map([...detail.text.matchAll(/#([A-Za-z0-9_]{2,30})/g)].map((m) => [m[1].toLowerCase(), m[1]])).values()].map((tag) => (
                  <span className="meta-tag" key={tag}>#{tag}</span>
                ))}
              </div>
            </DetailMeta>
            <DetailActions>
              <DetailActionButton aria-label="Bagikan" onPress={() => setShareItem(detail)}><span title="Bagikan" style={{ display: 'inline-flex' }}><Share2 size={20} strokeWidth={1.8} /></span></DetailActionButton>
              <DetailActionButton isDisabled={copyBusy} onPress={async () => {
                if (copyBusy) return
                setCopyBusy(true)
                try {
                  await copyToClipboard(`${window.location.origin}/confessions/${detail.id}`)
                  ui.showToast('Tautan langsung pengakuan disalin.')
                } catch { ui.showToast('Gagal menyalin tautan.') } finally { setCopyBusy(false) }
              }}>{copyBusy ? <SpinIcon size={18} /> : <Link2 size={19} strokeWidth={1.8} />} Salin tautan</DetailActionButton>
              <DetailActionButton onPress={randomCard}><Shuffle size={19} strokeWidth={1.8} /> Acak</DetailActionButton>
            </DetailActions>
            {(() => {
              const related = board.items
                .filter((i) => i.id !== detail.id && (i.category === detail.category || (detail.campus && i.campus === detail.campus)))
                .slice(0, 3)
              if (!related.length) return null
              return (
                <section style={{ marginTop: 36 }}>
                  <H2 style={{ fontSize: 19, marginBottom: 4 }}>Pengakuan terkait</H2>
                  <div style={{ display: 'flex', flexDirection: 'column', marginTop: 8 }}>
                    {related.map((item) => (
                      <RelatedCard key={item.id} prefetch href={`/confessions/${item.id}`}
                        style={{ ['--cat-bar' as string]: CATEGORY_THEME[item.category].bar, ['--cat-bg' as string]: CATEGORY_THEME[item.category].bg, ['--cat-ink' as string]: CATEGORY_THEME[item.category].ink }}>
                        <CategoryPill category={item.category} />
                        <p>{item.text}</p>
                        <small title={`${item.alias} · ${fullTime(item.at)}`}>{item.alias} · {compactTime(item.at)}</small>
                      </RelatedCard>
                    ))}
                  </div>
                </section>
              )
            })()}
          </> : <Empty>
            <EmptyIcon aria-hidden="true"><i><SearchX size={26} /></i></EmptyIcon>
            <strong>Pengakuan tidak ditemukan</strong>
            <p>Pengakuan ini mungkin sudah dihapus, disembunyikan laporan, atau belum lolos moderasi.</p>
            <LinkButton href="/">Kembali ke Papan</LinkButton>
          </Empty>}
        </PageMain>
      )}

      </motion.div>

      {view !== 'explore' && view !== 'detail' && (
      <BottomNav aria-label="Navigasi utama"><div>
        <NavLink prefetch href="/" className={pathname === '/' ? 'active' : ''}><Home size={24} strokeWidth={1.8} /><span>Papan</span></NavLink>
        <NavLink prefetch href="/campuses" className={pathname.startsWith('/campuses') ? 'active' : ''}><GraduationCap size={24} strokeWidth={1.8} /><span>Kampus</span></NavLink>
        <WriteLink prefetch href="/write" aria-label="Tulis pengakuan" className={pathname === '/write' ? 'active' : ''}><PenLine size={20} strokeWidth={1.9} /></WriteLink>
        <NavLink prefetch href="/me" className={pathname === '/me' ? 'active' : ''}><UserRound size={24} strokeWidth={1.8} /><span>Saya</span></NavLink>
        <NavLink prefetch href="/rules" className={pathname === '/rules' || pathname === '/about' ? 'active' : ''}><ScrollText size={24} strokeWidth={1.8} /><span>Aturan</span></NavLink>
      </div></BottomNav>
      )}

      {/* Composer dialog dari papan; halaman penuh ada di /write */}
      <BottomSheet open={ui.composerOpen} onOpenChange={ui.setComposerOpen} label="Tempel pengakuan" snapPoints={[0.72, 0.94]}>
        <Sheet>
          <SheetHead><h3>Tempel pengakuan</h3>
            <IconButton aria-label="Tutup" onPress={() => ui.setComposerOpen(false)}><X size={20} /></IconButton></SheetHead>
          {composerInner}
        </Sheet>
      </BottomSheet>

      {/* Share gambar */}
      <BottomSheet open={!!shareItem} onOpenChange={(open) => { if (!open) setShareItem(null) }} label="Bagikan sebagai gambar" snapPoints={[0.8, 0.95]}>
        <Sheet>
          <SheetHead><h3>Bagikan sebagai gambar</h3>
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
            {shareBusy ? <SpinIcon size={16} /> : <Share2 size={16} />} {shareBusy ? 'Menyiapkan…' : 'Bagikan Gambar ke WA / Sosial'}
          </PrimaryButton>
          <GhostButton style={{ width: '100%' }} isDisabled={downloadBusy} onPress={async () => {
            if (!shareItem || downloadBusy) return
            setDownloadBusy(true)
            try {
              downloadBlob(await (await loadShareImage())(shareItem, shareFormat))
              ui.showToast('Gambar PNG diunduh.')
            } catch { ui.showToast('Gagal mengunduh gambar. Coba lagi.') } finally { setDownloadBusy(false) }
          }}>{downloadBusy ? <SpinIcon size={15} /> : null} {downloadBusy ? 'Menyiapkan…' : 'Unduh PNG'}</GhostButton>
          <Note style={{ textAlign: 'center' }}>Gambar 1080px, tajam untuk WA Story, status, dan feed sosial.</Note>
        </Sheet>
      </BottomSheet>

      <BottomSheet open={!!confirm} onOpenChange={(open) => { if (!open && !confirmBusy) setConfirm(null) }} dismissible={!confirmBusy} label={confirm?.title || 'Konfirmasi'} snapPoints={[0.45, 0.75]}>
        <Sheet>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <ConfirmIcon className={confirm?.danger ? 'danger' : ''} aria-hidden="true">
              {confirm?.danger ? <Trash2 size={24} /> : <ShieldCheck size={24} />}
            </ConfirmIcon>
            <div>
              <h3 style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-.02em', margin: '2px 0 8px' }}>{confirm?.title}</h3>
              <p style={{ margin: 0, color: token.inkSoft, fontSize: 14.5, lineHeight: 1.65 }}>{confirm?.body}</p>
            </div>
          </div>
          <Row style={{ flexWrap: 'nowrap', gap: 10 }}>
            <GhostButton style={{ flex: 'none', width: 'calc(50% - 5px)', minHeight: 48, whiteSpace: 'nowrap' }} isDisabled={confirmBusy} onPress={() => setConfirm(null)}>Batal</GhostButton>
            {confirm?.danger
              ? <DangerButton isDisabled={confirmBusy} onPress={async () => {
                  setConfirmBusy(true)
                  try { await confirm.onConfirm() } finally { setConfirmBusy(false); setConfirm(null) }
                }}>{confirmBusy ? <><SpinIcon size={15} /> Memproses…</> : confirm.confirmLabel}</DangerButton>
              : <PrimaryButton style={{ flex: 'none', width: 'calc(50% - 5px)', minHeight: 48, whiteSpace: 'nowrap' }} isDisabled={confirmBusy} onPress={async () => {
                  if (!confirm) return
                  setConfirmBusy(true)
                  try { await confirm.onConfirm() } finally { setConfirmBusy(false); setConfirm(null) }
                }}>{confirmBusy ? <><SpinIcon size={15} /> Memproses…</> : confirm?.confirmLabel}</PrimaryButton>}
          </Row>
        </Sheet>
      </BottomSheet>

      {ui.toast && (
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: 16, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }}
          style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 60, pointerEvents: 'none' }}>
          <Toast role="status">{ui.toast}</Toast>
        </motion.div>
      )}
    </App>
  )
}

function ConfessionCard({ item, index = 0, forceVariant, defaultOpen = false, reactedKeys, onReact, onReport, onShare, onComment, onLikeComment, deviceId, showToast, onCampus, onDetail }: {
  index?: number
  forceVariant?: 'featured' | 'quote'
  defaultOpen?: boolean
  item: Confession
  reactedKeys: ReactionKey[]
  onReact: (id: string, key: ReactionKey) => Promise<boolean>
  onReport: (id: string) => Promise<boolean>
  onShare: (item: Confession) => void
  onComment: (id: string, alias: string, text: string, parentId?: string) => Promise<boolean>
  onLikeComment: (commentId: string) => Promise<boolean>
  deviceId: string
  showToast: (t: string) => void
  onCampus: (name: string) => void
  onDetail: (item: Confession) => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [commentText, setCommentText] = useState('')
  const [commentAlias, setCommentAlias] = useLocalStorage('unsaid-alias', '')
  const [replyTo, setReplyTo] = useState<string | undefined>(undefined)
  const [sending, setSending] = useState(false)
  // Reaksi optimistis lokal: klik langsung mengubah hitungan di semua
  // halaman (papan/detail/jelajah), server menyimpan, gagal kembali.
  const [reactions, setReactions] = useState(item.reactions)
  const [myReaction, setMyReaction] = useState<ReactionKey | undefined>(reactedKeys[0])
  const [reactPending, setReactPending] = useState<ReactionKey | null>(null)
  useEffect(() => { if (!reactPending) { setReactions(item.reactions); setMyReaction(reactedKeys[0]) } },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [item.id, item.reactions.hati, item.reactions.api, item.reactions.tertawa, reactedKeys[0]])
  const handleReact = async (key: ReactionKey) => {
    if (reactPending) return
    const prevReactions = reactions
    const prevMine = myReaction
    const next = { ...reactions }
    if (prevMine) next[prevMine] = Math.max(0, next[prevMine] - 1)
    const cancelling = prevMine === key
    if (!cancelling) next[key] = next[key] + 1
    setReactions(next)
    setMyReaction(cancelling ? undefined : key)
    setReactPending(key)
    const ok = await onReact(item.id, key)
    setReactPending(null)
    if (!ok) { setReactions(prevReactions); setMyReaction(prevMine) }
  }
  const [localComments, setLocalComments] = useState(item.comments)
  const [visibleRoots, setVisibleRoots] = useState(5)
  const commentSentinel = useRef<HTMLDivElement | null>(null)
  useEffect(() => { setVisibleRoots(5) }, [item.id])
  useEffect(() => {
    const node = commentSentinel.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setVisibleRoots((v) => v + 5)
    }, { rootMargin: '240px' })
    io.observe(node)
    return () => io.disconnect()
  }, [open, visibleRoots, localComments.length])
  useEffect(() => { setLocalComments(item.comments) }, [item.id, item.comments.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const [likedComments, setLikedComments] = useLocalStorage<string[]>('unsaid-liked-comments', [])
  const [likePending, setLikePending] = useState<string | null>(null)
  const toggleLike = async (commentId: string) => {
    if (likePending) return
    const liked = (likedComments || []).includes(commentId)
    const prev = localComments
    setLocalComments(localComments.map((c) => c.id === commentId
      ? { ...c, likes: Math.max(0, (c.likes || 0) + (liked ? -1 : 1)) } : c))
    setLikedComments(liked ? (likedComments || []).filter((x) => x !== commentId) : [...(likedComments || []), commentId])
    setLikePending(commentId)
    const ok = await onLikeComment(commentId)
    setLikePending(null)
    if (!ok) {
      setLocalComments(prev)
      setLikedComments(likedComments || [])
    }
  }
  const sendComment = async () => {
    if (sending || commentText.trim().length < 2) return
    setSending(true)
    const text = commentText.trim()
    const ok = await onComment(item.id, commentAlias || '', text, replyTo)
    setSending(false)
    if (ok) {
      setLocalComments((prev) => [...prev, {
        id: `k-${Date.now()}`, alias: (commentAlias || '').trim() || 'Anonim', text,
        at: Date.now(), parentId: replyTo, ownerId: deviceId, likes: 0,
      }])
      setCommentText(''); setReplyTo(undefined)
    }
  }
  const reduceMotion = useReducedMotion()
  const theme = CATEGORY_THEME[item.category]
  const seed = hashSeed(item.id)
  const variant = forceVariant || (index % 8 === 0 ? 'featured' : (item.text.length <= 95 || seed % 3 === 0) ? 'quote' : '')
  const serial = String(seed % 10000).padStart(4, '0')
  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: reduceMotion ? 0 : 0.32, delay: reduceMotion ? 0 : Math.min(index % 6, 5) * 0.045, ease: [0.22, 0.68, 0.26, 1] }}>
    <Card className={variant} style={{ ['--card-color' as string]: item.color, ['--cat-bg' as string]: theme.bg, ['--cat-ink' as string]: theme.ink, ['--cat-bar' as string]: theme.bar, ['--orb-x' as string]: `${72 + (seed % 24)}%`, ['--accent-w' as string]: `${18 + (seed % 46)}%` }}>
      {!defaultOpen && featuredLabel(item) && <FeaturedBadge title={item.aiScore !== undefined ? `Skor AI ${item.aiScore}/100` : 'Dari reaksi pembaca'}><Flame size={12} /> {featuredLabel(item)}</FeaturedBadge>}
      <CardMeta>
        <UserAvatar seed={`${item.alias}-${item.ownerId || item.id}`} />
        <Who><strong title={item.alias}>{item.alias}</strong><small title={fullTime(item.at)}>{compactTime(item.at)}</small></Who>
        <CategoryPill category={item.category} />
      </CardMeta>
      <CardText onClick={() => onDetail(item)}>
        <RichText text={item.text} onToken={(t) => window.dispatchEvent(new CustomEvent('unsaid-token', { detail: t }))} />
      </CardText>
      {item.campus && <div style={{ marginBottom: 12 }}><QuietButton onPress={() => onCampus(item.campus as string)}>{item.campus}</QuietButton></div>}
      {(item.instagramMentions || []).length > 0 && (
        <Row style={{ marginBottom: 12, gap: 8 }}>
          {(item.instagramMentions || []).map((username) => (
            <a key={username} href={`https://www.instagram.com/${username}/`} target="_blank" rel="noreferrer"
              style={{ fontSize: 13, fontWeight: 600, color: '#0095F6', textDecoration: 'none' }}>IG @{username}</a>
          ))}
        </Row>
      )}
      <CardActions>
        <ToggleButtonGroup aria-label="Reaksi" selectionMode="single" style={{ display: 'inline-flex', flexWrap: 'nowrap' }}
          isDisabled={!!reactPending}
          selectedKeys={myReaction ? [myReaction] : []}
          onSelectionChange={(keys) => {
            // Satu user satu reaksi: pilih lain = ganti, pilih sama = batal.
            const next = [...keys] as ReactionKey[]
            const changed = next[0] || myReaction
            if (changed) handleReact(changed)
          }}>
          {REACTIONS.map(({ key, label, Icon }) => (
            <ReactionButton key={key} id={key} className={key} aria-label={label}>
              <span className="rx-icon" title={label}>{reactPending === key ? <SpinIcon size={14} strokeWidth={2} /> : <Icon size={20} strokeWidth={1.8} />}</span><span className="rx-count">{reactions[key]}</span>
            </ReactionButton>
          ))}
        </ToggleButtonGroup>
        <IconButton aria-label="Komentar" onPress={() => setOpen((v) => !v)}>
          <MessageCircle size={20} strokeWidth={1.8} /><span className="action-count">{localComments.length}</span>
        </IconButton>
        <IconButton aria-label="Bagikan" onPress={() => onShare(item)}><span title="Bagikan" style={{ display: 'inline-flex' }}><Share2 size={20} strokeWidth={1.8} /></span></IconButton>
        <ActionMenu label="Aksi lain" items={[{
          id: 'report', label: 'Laporkan', Icon: Flag,
          onAction: () => confirmAction({
            title: 'Laporkan pengakuan ini?',
            body: 'Laporanmu anonim. Kartu yang dilaporkan 3 perangkat berbeda otomatis disembunyikan dari papan dan ditinjau moderasi.',
            confirmLabel: 'Laporkan',
            onConfirm: () => onReport(item.id),
          }),
        }]} />
      </CardActions>
      {open && (
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.22 }}>
        <Comments>
          {localComments.length === 0 && <Note>Belum ada komentar. Jadilah yang pertama menyemangati.</Note>}
          {(() => {
            const roots = localComments.filter((c) => !c.parentId || !localComments.some((p) => p.id === c.parentId))
            const repliesOf = (id: string) => localComments.filter((c) => c.parentId === id)
            const renderComment = (c: typeof localComments[number], isReply: boolean) => (
              <CommentBox key={c.id} className={isReply ? 'reply' : ''}>
                <CommentAvatar seed={`${c.alias}-${c.ownerId || c.id}`} />
                <div>
                  <div className="comment-head"><strong title={c.alias}>{c.alias}</strong><span title={fullTime(c.at)}>{compactTime(c.at)}</span></div>
                  <p>{c.text}</p>
                  <CommentActions>
                    <CommentActionButton aria-label="Sukai komentar"
                      className={(likedComments || []).includes(c.id) ? 'liked' : ''}
                      isDisabled={likePending === c.id}
                      onPress={() => toggleLike(c.id)}>
                      <span style={{ flex: 'none', width: 17, height: 17, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{likePending === c.id ? <SpinIcon size={12} strokeWidth={2} /> : <Heart size={17} strokeWidth={1.8} />}</span>
                      {(c.likes || 0) > 0 ? c.likes : ''}
                    </CommentActionButton>
                    <CommentActionButton aria-label="Balas komentar"
                      onPress={() => setReplyTo(isReply ? c.parentId : c.id)}>
                      <MessageCircle size={16} strokeWidth={1.8} /> Balas
                    </CommentActionButton>
                    {c.ownerId && c.ownerId === deviceId && (
                      <CommentActionButton aria-label="Hapus komentar" onPress={() => confirmAction({
                        title: 'Hapus komentar ini?', body: 'Komentar akan hilang dan tidak bisa dikembalikan.',
                        confirmLabel: 'Hapus', danger: true,
                        onConfirm: async () => {
                          const res = await fetch(`/api/comments/${c.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' })
                          const data = await res.json().catch(() => ({}))
                          if (data.ok) {
                            setLocalComments((prev) => prev.filter((x) => x.id !== c.id && x.parentId !== c.id))
                            showToast('Komentar dihapus.')
                          } else showToast('Gagal menghapus komentar.')
                        },
                      })}><Trash2 size={15} strokeWidth={1.8} /></CommentActionButton>
                    )}
                  </CommentActions>
                </div>
              </CommentBox>
            )
            const shown = roots.slice(0, visibleRoots)
            return (<>
              {shown.flatMap((root) => [
                renderComment(root, false),
                ...repliesOf(root.id).map((reply) => renderComment(reply, true)),
              ])}
              {roots.length > visibleRoots && (
                <div ref={commentSentinel} role="status" aria-label="Memuat komentar berikutnya">
                  {[0, 1].map((i) => (
                    <SkeletonRow key={i} aria-hidden="true" style={{ opacity: 1 - i * 0.25, padding: '12px 0', borderBottom: 0 }}>
                      <div className="avatar line" style={{ width: 32, height: 32 }} />
                      <div className="lines">
                        <div className="line" style={{ width: i ? '42%' : '30%', height: 11 }} />
                        <div className="line" style={{ width: i ? '68%' : '86%', height: 13, marginBottom: 2 }} />
                      </div>
                    </SkeletonRow>
                  ))}
                </div>
              )}
            </>)
          })()}
          {(() => {
            const replyBar = (
              <ReplyBar className={defaultOpen ? 'detail' : variant}>
                <div className="reply-inner">
                  <div className="reply-alias">
                    <span>Sebagai</span>
                    <Field aria-label="Nama samaran (opsional)">
                      <TextInput value={commentAlias || ''} maxLength={24} placeholder="Anonim"
                        onChange={(e) => setCommentAlias(e.target.value)} />
                    </Field>
                    {replyTo && <span className="replying">Membalas<button type="button" aria-label="Batal membalas" title="Batal membalas" onClick={() => setReplyTo(undefined)}><X size={12} strokeWidth={2.4} /> Batal</button></span>}
                  </div>
                  <div className="reply-row">
                    <CommentAvatar seed={commentAlias || 'Anonim'} />
                    <Field aria-label="Komentar" className="reply-field">
                      <TextInput value={commentText} maxLength={240}
                        onChange={(e) => setCommentText(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') sendComment() }}
                        placeholder={replyTo ? 'Balas komentar…' : 'Balas pengakuan ini…'} />
                    </Field>
                    <SendButton aria-label="Kirim komentar" onPress={sendComment}
                      isDisabled={sending || commentText.trim().length < 2}>
                      {sending ? <SpinIcon size={18} /> : <Send size={19} strokeWidth={1.9} />}
                    </SendButton>
                  </div>
                </div>
              </ReplyBar>
            )
            /* Detail: portal ke body agar bar fixed tidak terjebak transform
               animasi kartu; di feed bar lengket di dalam kartu. */
            return defaultOpen && typeof document !== 'undefined'
              ? createPortal(replyBar, document.body)
              : replyBar
          })()}
        </Comments>
        </motion.div>
      )}
    </Card>
    </motion.div>
  )
}

function ExploreReactions({ item, reactedKeys, onReact }: {
  item: Confession
  reactedKeys: ReactionKey[]
  onReact: (id: string, key: ReactionKey) => Promise<boolean>
}) {
  const [reactions, setReactions] = useState(item.reactions)
  const [mine, setMine] = useState<ReactionKey | undefined>(reactedKeys[0])
  const [pending, setPending] = useState<ReactionKey | null>(null)
  const handle = async (key: ReactionKey) => {
    if (pending) return
    const prev = reactions
    const prevMine = mine
    const next = { ...reactions }
    if (prevMine) next[prevMine] = Math.max(0, next[prevMine] - 1)
    const cancelling = prevMine === key
    if (!cancelling) next[key] = next[key] + 1
    setReactions(next)
    setMine(cancelling ? undefined : key)
    setPending(key)
    const ok = await onReact(item.id, key)
    setPending(null)
    if (!ok) { setReactions(prev); setMine(prevMine) }
  }
  return (
    <CardActions style={{ marginTop: 14 }}>
      <ToggleButtonGroup aria-label="Reaksi" selectionMode="single" isDisabled={!!pending}
        style={{ display: 'inline-flex', flexWrap: 'nowrap' }}
        selectedKeys={mine ? [mine] : []}
        onSelectionChange={(keys) => {
          const next = [...keys] as ReactionKey[]
          const changed = next[0] || mine
          if (changed) handle(changed)
        }}>
        {REACTIONS.map(({ key, label, Icon }) => (
          <ReactionButton key={key} id={key} className={key} aria-label={label}>
            <span className="rx-icon" title={label}>{pending === key ? <SpinIcon size={14} strokeWidth={2} /> : <Icon size={20} strokeWidth={1.8} />}</span><span className="rx-count">{reactions[key]}</span>
          </ReactionButton>
        ))}
      </ToggleButtonGroup>
    </CardActions>
  )
}

function MyConfessionsPage({ deviceId, onShare, showToast, onReact, reacted }: {
  deviceId: string; onShare: (item: Confession) => void; showToast: (t: string) => void
  onReact: (id: string, key: ReactionKey) => Promise<boolean>
  reacted: Record<string, ReactionKey[]>
}) {
  const [mine, setMine] = useState<Confession[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState('')
  const [editText, setEditText] = useState('')
  const [replyText, setReplyText] = useState<Record<string, string>>({})
  const [recovery] = useLocalStorage('unsaid-recovery-code', '')
  const [claimCode, setClaimCode] = useState('')
  const [igBusy, setIgBusy] = useState('')
  // Status IG hasil cek terakhir per pengakuan; mengalahkan igMediaId lama
  // bila postingannya ternyata sudah dihapus di Instagram.
  const [igPosted, setIgPosted] = useState<Record<string, boolean>>({})
  const checkInstagram = async (item: Confession) => {
    if (!item.igMediaId) return
    try {
      const res = await fetch(`/api/posts/${item.id}/instagram?deviceId=${encodeURIComponent(deviceId)}`)
      const data = await res.json()
      if (data.ok) setIgPosted((prev) => ({ ...prev, [item.id]: !!data.posted }))
    } catch { /* gagal cek: biarkan label apa adanya */ }
  }
  const [claimBusy, setClaimBusy] = useState(false)
  const [readBusy, setReadBusy] = useState(false)
  const [editBusy, setEditBusy] = useState(false)
  const [replyBusy, setReplyBusy] = useState('')
  const [tab, setTab] = useState<'pengakuan' | 'balasan' | 'media' | 'akun'>('pengakuan')
  const postToInstagram = async (item: Confession) => {
    setIgBusy(item.id)
    try {
      const res = await fetch(`/api/posts/${item.id}/instagram`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId }) })
      const data = await res.json()
      showToast(data.ok ? (data.already ? 'Pengakuan ini sudah ada di Instagram.' : 'Terposting ke Instagram @unsaid.official.menfess.') : (data.error || 'Gagal posting ke Instagram.'))
      if (data.ok) load()
    } catch { showToast('Gagal posting ke Instagram, coba lagi.') } finally { setIgBusy('') }
  }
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
  const profileName = mine[0]?.alias || 'Anonim'
  const totalReactionsMine = mine.reduce((n, p) => n + p.reactions.hati + p.reactions.api + p.reactions.tertawa, 0)
  const totalCommentsMine = mine.reduce((n, p) => n + p.comments.length, 0)
  const incoming = mine.flatMap((item) => item.comments.map((c) => ({ item, c })))
    .sort((a, b) => b.c.at - a.c.at)
  return (
    <PageMain style={{ paddingTop: 20 }}>
      {loading && mine.length === 0 ? (
        <ProfileHead role="status" aria-label="Memuat profil">
          <div style={{ flex: 1 }}>
            <div aria-hidden="true" className="unsaid-skel-line" style={{ width: '42%', height: 22, marginBottom: 12 }} />
            <div aria-hidden="true" className="unsaid-skel-line" style={{ width: '30%', height: 13, marginBottom: 14 }} />
            <div aria-hidden="true" className="unsaid-skel-line" style={{ width: '72%', height: 13 }} />
          </div>
          <div aria-hidden="true" className="unsaid-skel-line" style={{ flex: 'none', width: 64, height: 64, borderRadius: '50%' }} />
        </ProfileHead>
      ) : (
      <ProfileHead>
        <div>
          <h2>{profileName}</h2>
          <p className="alias">@{profileName.toLowerCase().replace(/\s+/g, '')}</p>
          <p className="bio">Pengakuan anonimku di Unsaid. Satu HP satu ID, tanpa daftar.</p>
          <p className="stats"><strong>{mine.length}</strong> pengakuan · <strong>{totalReactionsMine}</strong> reaksi · <strong>{totalCommentsMine}</strong> komentar</p>
        </div>
        <ProfileAvatar aria-hidden="true">
          <InitialAvatar name={profileName} size={64} />
        </ProfileAvatar>
      </ProfileHead>
      )}
      <ProfileActions>
        <LinkButton href="/write"><PenLine size={15} /> Tulis pengakuan</LinkButton>
        <GhostButton onPress={async () => {
          await copy(`${window.location.origin}/me`)
          showToast('Tautan profil disalin.')
        }}><Share2 size={15} /> Bagikan profil</GhostButton>
      </ProfileActions>
      <ProfileTabs role="tablist" aria-label="Profil saya">
        <ProfileTab aria-pressed={tab === 'pengakuan'} className={tab === 'pengakuan' ? 'active' : ''} onPress={() => setTab('pengakuan')}>Pengakuan</ProfileTab>
        <ProfileTab aria-pressed={tab === 'balasan'} className={tab === 'balasan' ? 'active' : ''} onPress={() => setTab('balasan')}>
          Balasan{unread > 0 && <span className="badge">{unread}</span>}
        </ProfileTab>
        <ProfileTab aria-pressed={tab === 'media'} className={tab === 'media' ? 'active' : ''} onPress={() => setTab('media')}>Media</ProfileTab>
        <ProfileTab aria-pressed={tab === 'akun'} className={tab === 'akun' ? 'active' : ''} onPress={() => setTab('akun')}>Akun</ProfileTab>
      </ProfileTabs>
      {tab === 'akun' && (<>
      <Sub style={{ marginTop: 16 }}>Satu HP satu ID akun. Hapus cookie/data tidak mengubah ID; ganti browser di HP yang sama diantisipasi lewat pemetaan sidik jari. Browser membatasi sinyal demi privasi, jadi simpan kode pemulihanmu untuk klaim yang pasti.</Sub>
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
          <GhostButton isDisabled={claimBusy || !claimCode.trim()} onPress={async () => {
            if (claimBusy) return
            setClaimBusy(true)
            try {
              const id = await claimWithCode(claimCode.trim())
              showToast(id ? 'Akun berhasil diklaim di perangkat ini.' : 'Kode pemulihan tidak ditemukan.')
              if (id) setTimeout(() => window.location.reload(), 600)
            } catch { showToast('Gagal mengklaim akun. Coba lagi.') } finally { setClaimBusy(false) }
          }}>{claimBusy ? <SpinIcon size={15} /> : null} {claimBusy ? 'Mengklaim…' : 'Klaim Akun'}</GhostButton>
        </CommentForm>
      </Panel>
      {unread > 0 && <Row style={{ marginBottom: 20 }}><GhostButton isDisabled={readBusy} onPress={async () => {
        if (readBusy) return
        setReadBusy(true)
        try {
          const res = await fetch('/api/me/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId }) })
          if (!res.ok) throw new Error('read failed')
          showToast('Semua komentar ditandai dibaca.'); load()
        } catch { showToast('Gagal menandai dibaca. Coba lagi.') } finally { setReadBusy(false) }
      }}>{readBusy ? <SpinIcon size={15} /> : null} {readBusy ? 'Memproses…' : `Tandai ${unread} komentar baru dibaca`}</GhostButton></Row>}
      </>)}
      {tab === 'pengakuan' && (<>
      {loading ? <FeedSkeleton label="Memuat pengakuanmu" rows={3} />
        : mine.length === 0 ? <Empty><EmptyIcon aria-hidden="true"><i><PenLine size={24} /></i></EmptyIcon><strong>Belum ada pengakuanmu</strong><p>Tempel pengakuan pertamamu dari tombol tulis di bawah, lalu kelola semuanya dari halaman ini.</p></Empty>
        : mine.map((item) => (
          <Card key={item.id} style={{ ['--card-color' as string]: item.color, ['--cat-bg' as string]: CATEGORY_THEME[item.category].bg, ['--cat-ink' as string]: CATEGORY_THEME[item.category].ink, ['--cat-bar' as string]: CATEGORY_THEME[item.category].bar }}>
            <CardMeta className="me-meta">
              <UserAvatar seed={`${item.alias}-${item.ownerId || item.id}`} />
              <Who><strong title={item.alias}>{item.alias}</strong><small title={fullTime(item.at)}>{compactTime(item.at)}</small></Who>
              <StatusBadge className={item.status} title={item.status === 'tahan' ? 'Antrean moderasi' : undefined}>{item.status === 'lolos' ? 'Tampil' : item.status === 'tahan' ? 'Antrean' : 'Ditolak'}</StatusBadge>
              <CategoryPill category={item.category} />
            </CardMeta>
            {editing === item.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, margin: '4px 0 16px' }}>
                <Field aria-label="Edit pengakuan">
                  <TextAreaInput value={editText} maxLength={500} onChange={(e) => setEditText(e.target.value)} />
                </Field>
                <Row>
                  <PrimaryButton isDisabled={editBusy} onPress={async () => {
                    if (editBusy) return
                    setEditBusy(true)
                    try {
                      const res = await fetch(`/api/posts/${item.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId, text: editText }) })
                      const data = await res.json()
                      showToast(data.ok ? 'Pengakuan diperbarui, moderasi ulang selesai.' : 'Gagal memperbarui pengakuan.')
                      if (data.ok) { setEditing(''); load() }
                    } catch { showToast('Gagal memperbarui pengakuan. Coba lagi.') } finally { setEditBusy(false) }
                  }}>{editBusy ? <SpinIcon size={15} /> : null} {editBusy ? 'Menyimpan…' : 'Simpan'}</PrimaryButton>
                  <GhostButton isDisabled={editBusy} onPress={() => setEditing('')}>Batal</GhostButton>
                </Row>
              </div>
            ) : <CardText style={{ cursor: 'default' }}>{item.text}</CardText>}
            {item.moderationReason && item.status !== 'lolos' && <ModerationNote><strong>Alasan moderasi:</strong> {item.moderationReason}</ModerationNote>}
            <Alias>— {item.alias}{item.campus ? ` · ${item.campus}` : ''}</Alias>
            <CardActions>
              <ExploreReactions key={item.id} item={item} reactedKeys={reacted[item.id] || []} onReact={onReact} />
              <IconButton aria-label="Bagikan" onPress={() => onShare(item)}><span title="Bagikan" style={{ display: 'inline-flex' }}><Share2 size={20} strokeWidth={1.8} /></span></IconButton>
              <ActionMenu label="Aksi pengakuan saya" onOpen={() => checkInstagram(item)} items={[
                ...(item.status === 'lolos' ? [{
                  id: 'instagram',
                  label: (igPosted[item.id] ?? !!item.igMediaId) ? 'Sudah di Instagram' : igBusy === item.id ? 'Memposting…' : 'Posting ke IG',
                  Icon: Instagram,
                  disabled: (igPosted[item.id] ?? !!item.igMediaId) || igBusy === item.id,
                  onAction: () => confirmAction({
                    title: 'Posting ke Instagram?',
                    body: 'Pengakuan ini akan diposting sebagai gambar ke @unsaid.official.menfess dan bisa dilihat publik. Mention Instagram di pengakuanmu ikut dimention di caption.',
                    confirmLabel: 'Posting',
                    onConfirm: () => postToInstagram(item),
                  }),
                }] : []),
                { id: 'edit', label: 'Edit', Icon: Pencil, onAction: () => { setEditing(item.id); setEditText(item.text) } },
                {
                  id: 'delete', label: 'Hapus', Icon: Trash2, danger: true,
                  onAction: () => confirmAction({
                    title: 'Hapus pengakuan ini?',
                    body: 'Pengakuan, reaksi, dan komentarnya akan hilang dari papan dan tidak bisa dikembalikan.',
                    confirmLabel: 'Hapus', danger: true,
                    onConfirm: async () => {
                      const res = await fetch(`/api/posts/${item.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' })
                      showToast((await res.json()).ok ? 'Pengakuan dihapus.' : 'Gagal menghapus pengakuan.')
                      load()
                    },
                  }),
                },
              ]} />
            </CardActions>
            {item.comments.length > 0 && (
              <QuietButton onPress={() => setTab('balasan')}>
                <MessageCircle size={14} /> {item.comments.length} komentar masuk
              </QuietButton>
            )}
          </Card>
        ))}
      </>)}
      {tab === 'balasan' && (
        loading ? <FeedSkeleton label="Memuat komentar masuk" rows={3} />
        : incoming.length === 0 ? (
          <Empty><EmptyIcon aria-hidden="true"><i><MessageCircle size={24} /></i></EmptyIcon>
            <strong>Belum ada balasan</strong>
            <p>Komentar yang masuk ke pengakuanmu akan tampil di sini.</p></Empty>
        ) : (
          <Comments>
            {incoming.map(({ item, c }) => (
              <CommentBox key={c.id} className={c.parentId ? 'reply' : ''}>
                <CommentAvatar seed={`${c.alias}-${c.ownerId || c.id}`} />
                <div>
                  <div className="comment-head"><strong title={c.alias}>{c.alias}</strong><span title={fullTime(c.at)}>{compactTime(c.at)}{!c.readAt && c.ownerId !== deviceId ? ' · baru' : ''}</span></div>
                  <p>{c.text}</p>
                  <Note style={{ marginTop: 8 }}>di pengakuanmu: “{item.text.slice(0, 80)}{item.text.length > 80 ? '…' : ''}”</Note>
                  <CommentForm>
                    <Field aria-label="Balas komentar">
                      <TextInput value={replyText[c.id] || ''} maxLength={240}
                        onChange={(e) => setReplyText({ ...replyText, [c.id]: e.target.value })} placeholder="Balas komentar ini…" />
                    </Field>
                    <PrimaryButton aria-label="Balas" style={{ padding: '12px 16px' }}
                      isDisabled={replyBusy === c.id || (replyText[c.id] || '').trim().length < 2}
                      onPress={async () => {
                      const text = (replyText[c.id] || '').trim()
                      if (text.length < 2 || replyBusy) return
                      setReplyBusy(c.id)
                      try {
                        const res = await fetch(`/api/posts/${item.id}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId, alias: item.alias, text, parentId: c.parentId || c.id }) })
                        const data = await res.json().catch(() => ({}))
                        if (!res.ok) { showToast(data.reason ? `Balasan tidak lolos moderasi: ${data.reason}` : 'Balasan gagal terkirim.'); return }
                        setReplyText({ ...replyText, [c.id]: '' }); showToast('Balasan terkirim.'); load()
                      } catch { showToast('Balasan gagal terkirim. Coba lagi.') } finally { setReplyBusy('') }
                    }}>{replyBusy === c.id ? <SpinIcon size={16} /> : <Send size={16} />}</PrimaryButton>
                    {c.ownerId === deviceId && <IconButton aria-label="Hapus komentar" onPress={() => confirmAction({
                      title: 'Hapus komentar ini?', body: 'Komentar akan hilang dan tidak bisa dikembalikan.',
                      confirmLabel: 'Hapus', danger: true,
                      onConfirm: async () => {
                        const res = await fetch(`/api/comments/${c.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' })
                        const data = await res.json().catch(() => ({}))
                        showToast(data.ok ? 'Komentar dihapus.' : 'Gagal menghapus komentar.')
                        if (data.ok) load()
                      },
                    })}><Trash2 size={15} /></IconButton>}
                  </CommentForm>
                </div>
              </CommentBox>
            ))}
          </Comments>
        )
      )}
      {tab === 'media' && (
        loading ? <FeedSkeleton label="Memuat media pengakuanmu" rows={3} />
        : mine.length === 0 ? (
          <Empty><EmptyIcon aria-hidden="true"><i><Share2 size={24} /></i></EmptyIcon>
            <strong>Belum ada media</strong>
            <p>Pengakuanmu bisa dibagikan sebagai gambar dari sini.</p></Empty>
        ) : (
          <MediaGrid>
            {mine.map((item) => (
              <MediaTile key={item.id} aria-label={`Bagikan pengakuan sebagai gambar: ${item.text.slice(0, 60)}`}
                onPress={() => onShare(item)}>
                <span>{item.text}</span>
                <small>{item.category} · {item.reactions.hati + item.reactions.api + item.reactions.tertawa} reaksi</small>
              </MediaTile>
            ))}
          </MediaGrid>
        )
      )}
    </PageMain>
  )
}

function CampusesPage({ items, onPick }: { items: Confession[]; onPick: (k: { id: string; name: string }) => void }) {
  const [list, setList] = useState<{ id: string; name: string; abbreviation: string; province: string; city: string; group: string; logo?: string }[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { import('../../data/campuses.json').then((m) => setList(m.default.campuses)).finally(() => setLoading(false)) }, [])
  const counts = new Map<string, number>()
  items.forEach((i) => { if (i.campus) counts.set(i.campus, (counts.get(i.campus) || 0) + 1) })
  const shown = list.filter((k) => !q || `${k.name} ${k.abbreviation} ${k.city} ${k.province}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <PageMain>
      <SectionEyebrow>Kampus Indonesia</SectionEyebrow>
      <H2>Papan Kampus</H2>
      <Sub>Pilih kampus untuk melihat pengakuan dari kampus itu. Data kampus berbasis PDDikti, logo dari Wikimedia.</Sub>
      <SearchBox aria-label="Cari kampus" value={q} onChange={setQ}>
        <Search size={17} />
        <TextInput placeholder="Cari kampus…" />
        {q && <IconButton aria-label="Hapus pencarian" onPress={() => setQ('')}><X size={15} /></IconButton>}
      </SearchBox>
      {loading ? <FeedSkeleton label="Memuat daftar kampus" rows={5} /> : (
      <CampusGrid>
        {shown.map((k, i) => {          return (
          <CampusCard key={k.id} onPress={() => onPick(k)}>
            <CampusTop>
              <CampusLogo name={k.name} logo={k.logo} />
              <ArrowUpRight size={18} aria-hidden="true" />
            </CampusTop>
            <strong>{k.name}</strong>
            <small>{k.group} · {k.city}{k.city ? ', ' : ''}{k.province}</small>
            <CountPill>{counts.get(k.name) || 0} pengakuan di papan</CountPill>
          </CampusCard>
          )
        })}
      </CampusGrid>
      )}
    </PageMain>
  )
}

function InfoPage({ kind }: { kind: 'rules' | 'about' }) {
  return (
    <PageMain>
      <SectionEyebrow>{kind === 'rules' ? 'Keamanan papan' : 'Unsaid'}</SectionEyebrow>
      <H2>{kind === 'rules' ? 'Aturan Papan' : 'Tentang Unsaid'}</H2>
      <Sub>{kind === 'rules' ? 'Agar papan tetap aman untuk semua orang.' : 'Papan pengakuan anonim untuk kampus dan umum.'}</Sub>
      <Panel>
        {kind === 'rules' ? <>
          <RuleRow><RuleIcon><HeartHandshake size={19} /></RuleIcon>
            <p><strong>Jaga orang lain.</strong> Jangan tulis nama lengkap, alamat, nomor telepon, atau data pribadi siapa pun. Fitnah, doxing, pelecehan, ancaman, dan spam ditahan atau ditolak moderasi.</p></RuleRow>
          <RuleRow><RuleIcon><ShieldCheck size={19} /></RuleIcon>
            <p><strong>Moderasi berlapis dan ketat.</strong> Pengakuan dan komentar dinilai AI dan filter lokal sebelum tampil. Yang meragukan masuk antrean, tidak tampil, dan tidak diposting ke Instagram. Kartu yang dilaporkan 3 perangkat berbeda otomatis disembunyikan.</p></RuleRow>
          <RuleRow><RuleIcon><Scale size={19} /></RuleIcon>
            <p><strong>Dilarang dan ditolak:</strong> ujaran kebencian berbasis suku, agama, ras, antargolongan, atau identitas; ancaman kekerasan; pelecehan dan perundungan terarah; menyebar data pribadi orang lain; fitnah dan tuduhan menyebut nama orang; konten seksual melibatkan anak; dorongan bunuh diri atau menyakiti diri; penipuan; spam; dan ajakan melakukan tindak kriminal. Papan ini taat hukum Indonesia, termasuk UU ITE dan perlindungan data pribadi.</p></RuleRow>
          <RuleRow><RuleIcon><Smartphone size={19} /></RuleIcon>
            <p><strong>Satu HP satu ID.</strong> Akunmu terikat perangkat lewat sidik jari browser. Hapus cookie tidak mengubah ID, ganti browser di HP yang sama diantisipasi pemetaan sidik jari. Simpan kode pemulihan di halaman Saya untuk klaim yang pasti, karena browser membatasi sinyal demi privasi.</p></RuleRow>
          <RuleRow><RuleIcon><Heart size={19} /></RuleIcon>
            <p><strong>Butuh bantuan?</strong> Bila kamu sedang tertekan, cerita ke orang terdekat atau tenaga profesional. Papan ini tempat curhat, bukan pengganti bantuan darurat.</p></RuleRow>
        </> : <>
          <RuleRow><RuleIcon><MessagesSquare size={19} /></RuleIcon>
            <p><strong>Unsaid — tulis yang tak terucap.</strong> Papan pengakuan anonim: tempel, beri reaksi, komentar, lalu bagikan sebagai gambar ke WA dan sosial.</p></RuleRow>
          <RuleRow><RuleIcon><ShieldCheck size={19} /></RuleIcon>
            <p>Dibangun dengan Next.js, React Aria, Emotion, Neon, moderasi AI Bynara, dan notifikasi Firebase. Data kampus berbasis PDDikti.</p></RuleRow>
          <RuleRow><RuleIcon><UserRound size={19} /></RuleIcon>
            <p>Pengakuanmu bisa dikelola di halaman Saya: edit, hapus, balas komentar, dan lihat status moderasinya.</p></RuleRow>
        </>}
      </Panel>
    </PageMain>
  )
}
