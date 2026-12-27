'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import styled from '@emotion/styled'
import {
  Button, Dialog, Heading, Modal, ModalOverlay,
  ToggleButton, ToggleButtonGroup,
} from 'react-aria-components'
import {
  ArrowUpRight, Bell, Briefcase, ChevronDown, Clock3, EyeOff, Flag, Flame, GraduationCap, HandHeart, Heart,
  HeartHandshake, Home, Laugh, MessageCircle, MessagesSquare, PenLine, Quote, Scale, ScrollText, Search, SearchX,
  Send, Share2, ShieldCheck, Shuffle, Smartphone, Trash2, TrendingUp, UserRound, X,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { formatDistanceToNow } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { useCopyToClipboard, useIntersection, useLocalStorage } from 'react-use'
import {
  CATEGORIES, CARD_COLORS, MAX_CONFESSION_LENGTH, isValidInstagramUsername,
  type Category, type Confession, type ReactionKey,
} from '../../domain/confession'
import { motion, useReducedMotion } from 'motion/react'
import { claimWithCode } from '../../infrastructure/device-identity'
import { useBoard } from '../hooks/use-board'
import type { ShareFormat } from '../share-image'
const loadShareImage = () => import('../share-image').then((m) => m.renderShareImage)
import {
  token, shadowCard, shadowPop, instagramGradient, PrimaryButton, GhostButton, QuietButton, IconButton, Chip,
  Field, FieldLabel, TextInput, TextAreaInput, SearchBox, FilterSelect,
} from '../ui'

const REACTIONS: { key: ReactionKey; label: string; Icon: typeof Heart }[] = [
  { key: 'hati', label: 'Hati', Icon: Heart },
  { key: 'peluk', label: 'Peluk', Icon: HandHeart },
  { key: 'tertawa', label: 'Tertawa', Icon: Laugh },
]

const CATEGORY_THEME: Record<Category, { Icon: typeof Heart; bg: string; ink: string; bar: string }> = {
  'Cinta': { Icon: Heart, bg: '#FDF0F6', ink: '#B91C5C', bar: '#E7548C' },
  'Sekolah/Kampus': { Icon: GraduationCap, bg: '#EEF2FB', ink: '#4059A8', bar: '#5B7FD4' },
  'Kerja': { Icon: Briefcase, bg: '#FFF4E8', ink: '#9A5B13', bar: '#E08A2E' },
  'Keluarga': { Icon: Home, bg: '#EAF6EF', ink: '#177245', bar: '#3FA46A' },
  'Rahasia': { Icon: EyeOff, bg: '#F1EEFA', ink: '#5B4B9E', bar: '#7C6BC4' },
  'Lucu': { Icon: Laugh, bg: '#FFF8E1', ink: '#8A6D1F', bar: '#D9A514' },
}

/* ---------- Emotion layout: profesional modern ---------- */
const App = styled.div`min-height: 100dvh; background: ${token.paper}; color: ${token.ink};`
const Wrap = styled.div`max-width: 1040px; margin: 0 auto; padding: 0 18px;`
const TopBar = styled.header`
  position: sticky; top: 0; z-index: 40;
  background: rgba(255,255,255,.9); backdrop-filter: blur(16px) saturate(1.4); -webkit-backdrop-filter: blur(16px) saturate(1.4);
  border-bottom: 1px solid ${token.line};
  box-shadow: 0 1px 0 rgba(255,255,255,.8), 0 12px 28px -24px rgba(16,24,40,.35);
  &::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px;
    background: ${instagramGradient}; opacity: .85; }
  > div { padding-top: 11px; padding-bottom: 11px; }
`
const MastMeta = styled.div`display: none;`
const MastRow = styled.div`display: flex; align-items: center; justify-content: space-between; gap: 14px;`
const Brand = styled.span`display: inline-flex; align-items: center; gap: 10px; font-size: 22px; line-height: 1; font-weight: 800; letter-spacing: -.03em;
  i { width: 34px; height: 34px; border-radius: 11px; background: ${instagramGradient}; color: #fff; font-style: normal;
      display: inline-flex; align-items: center; justify-content: center; font-size: 18px; font-weight: 800;
      box-shadow: 0 8px 18px -8px rgba(214,41,118,.65); }`
const Hero = styled.section`position: relative; padding: 44px 0 8px;
  &::before { content: ''; position: absolute; inset: 0 -18px auto; height: 420px; pointer-events: none;
    background-image: radial-gradient(circle, #D9DEE7 1.2px, transparent 1.2px); background-size: 22px 22px;
    -webkit-mask-image: linear-gradient(180deg, rgba(0,0,0,.55), transparent 78%); mask-image: linear-gradient(180deg, rgba(0,0,0,.55), transparent 78%); }
  > * { position: relative; }`
const HeroGrid = styled.div`display: block;
  @media (min-width: 860px) { display: grid; gap: 30px; align-items: center; grid-template-columns: minmax(0, 1.25fr) minmax(280px, .75fr); }`
const HeroCards = styled.div`position: relative; min-height: 252px; margin-top: 30px;
  @media (min-width: 860px) { min-height: 248px; margin-top: 0; }`
const MiniCard = styled.div`position: absolute; width: min(300px, 82%); background: ${token.surface};
  border: 1px solid ${token.line}; border-radius: 18px; box-shadow: ${shadowPop}; padding: 16px 18px;
  p { margin: 8px 0 10px; font-size: 15px; font-weight: 650; line-height: 1.55; }
  small { color: ${token.inkFaint}; font-weight: 600; font-size: 12px; }
  &.back { top: 0; right: 0; transform: rotate(3.5deg); opacity: .92; }
  &.front { bottom: 0; left: 0; transform: rotate(-2.5deg); border-top: 4px solid transparent;
    background: linear-gradient(${token.surface}, ${token.surface}) padding-box, ${instagramGradient} border-box; }`
const SectionEyebrow = styled.p`margin: 0 0 8px; display: flex; align-items: center; gap: 10px;
  font-size: 11.5px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: ${token.accentDark};
  &::after { content: ''; height: 1px; flex: 0 0 44px; background: ${instagramGradient}; border-radius: 999px; }`
const Eyebrow = styled.p`margin: 0 0 16px; display: inline-flex; align-items: center; gap: 8px;
  font-size: 12px; font-weight: 700; letter-spacing: .04em; color: ${token.accentDark};
  background: ${token.accentSoft}; border: 1px solid #F6D9E7; border-radius: 999px; padding: 6px 12px;
  &::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: ${instagramGradient}; }`
const H1 = styled.h1`
  font-weight: 800; letter-spacing: -.035em;
  font-size: clamp(34px, 9vw, 56px); line-height: 1.08; margin: 0 0 16px; max-width: 660px;
  em { font-style: normal; background: ${instagramGradient}; -webkit-background-clip: text; background-clip: text; color: transparent; }
`
const Lead = styled.p`margin: 0 0 26px; font-size: 16px; line-height: 1.7; color: ${token.inkSoft}; max-width: 560px;`
const Row = styled.div`display: flex; flex-wrap: wrap; gap: 12px; align-items: center;`
const Stats = styled.div`margin: 30px 0 0; display: flex; gap: 0; background: ${token.surface}; border: 1px solid ${token.line};
  border-radius: 18px; box-shadow: ${shadowCard}; overflow: hidden;
  > span { flex: 1; padding: 16px 18px; font-size: 12.5px; font-weight: 600; color: ${token.inkFaint}; line-height: 1.45; }
  > span + span { border-left: 1px solid ${token.line}; }
  strong { display: block; color: ${token.ink}; font-size: 22px; font-weight: 800; letter-spacing: -.02em; }
  svg { color: ${token.accent}; margin-bottom: 6px; display: block; }`
const Main = styled.main`padding: 34px 0 150px;`
const H2 = styled.h2`font-weight: 800; font-size: clamp(26px, 7vw, 36px); letter-spacing: -.03em; margin: 0 0 8px;`
const Sub = styled.p`margin: 0 0 24px; color: ${token.inkSoft}; font-size: 14.5px; line-height: 1.65; max-width: 620px;`
const Toolbar = styled.div`display: flex; flex-direction: column; gap: 12px; margin-bottom: 12px;
  @media (min-width: 720px) { flex-direction: row; align-items: center; }`
const FilterBar = styled.div`
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; align-items: start;
  padding: 16px; background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 18px; box-shadow: ${shadowCard};
  @media (min-width: 720px) { grid-template-columns: 1.2fr 1fr 1fr auto; align-items: end; }
  > :last-child { grid-column: span 2; }
  @media (min-width: 720px) { > :last-child { grid-column: auto; } }
`
const Segmented = styled(ToggleButtonGroup)`
  display: flex; border: 1px solid ${token.line}; border-radius: 999px; padding: 4px; background: #EEF0F3;
  button {
    flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    border: 0; background: transparent; border-radius: 999px; padding: 8px 13px; min-height: 38px;
    font: inherit; font-weight: 600; font-size: 13.5px; color: ${token.inkSoft}; cursor: pointer; white-space: nowrap;
  }
  button[data-selected] { background: ${token.surface}; color: ${token.ink}; box-shadow: 0 1px 4px rgba(16,24,40,.14); }
  button[data-focus-visible] { outline: 3px solid rgba(214,41,118,.4); outline-offset: 1px; }
`
const ChipRow = styled(ToggleButtonGroup)`display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; min-height: 38px;`
const Masonry = styled.div`columns: 1; column-gap: 18px; margin-top: 6px; min-height: 420px;
  @media (min-width: 620px) { columns: 2; } @media (min-width: 980px) { columns: 3; }`
const Card = styled.article`
  position: relative; break-inside: avoid; margin: 0 0 18px; overflow: hidden; isolation: isolate;
  background:
    radial-gradient(320px 200px at var(--orb-x, 88%) -40px, var(--cat-bg, #F1F3F6) 0%, transparent 62%),
    ${token.surface};
  border: 1px solid ${token.line}; border-radius: 22px; padding: 18px 18px 12px;
  box-shadow: ${shadowCard}, inset 0 1px 0 rgba(255,255,255,.9);
  transition: box-shadow .25s ease, transform .25s ease;
  &::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; z-index: 2;
    background: linear-gradient(90deg, var(--cat-bar, ${token.lineStrong}), ${'#D62976'} 55%, ${'#962FBF'}); }
  &::after { content: ''; position: absolute; inset: 7px; border: 1px solid var(--cat-bg, ${token.line});
    border-radius: 16px; pointer-events: none; z-index: 0; opacity: .85; }
  > *:not([data-art]) { position: relative; z-index: 1; }
  [data-art] { transition: transform .5s ease, opacity .5s ease; }
  &:hover { box-shadow: ${shadowPop}, inset 0 1px 0 rgba(255,255,255,.9); transform: translateY(-3px); }
  &:hover [data-art] { transform: translate(-6px, 6px) scale(1.06) rotate(-2deg); }
  &:active { transform: translateY(-1px) scale(.995); }
  &.quote { background:
      radial-gradient(360px 240px at var(--orb-x, 90%) -60px, rgba(255,255,255,.95) 0%, transparent 60%),
      linear-gradient(150deg, var(--cat-bg, ${token.surface}), ${token.surface} 78%);
    padding: 24px 22px 14px; }
  &.quote::before { height: 0; }
  &.featured { color: #FFFFFF; border-color: #26282F; padding: 26px 24px 14px;
    background:
      radial-gradient(420px 260px at 92% -60px, rgba(214,41,118,.38) 0%, transparent 58%),
      radial-gradient(340px 240px at -10% 108%, rgba(79,91,213,.34) 0%, transparent 58%),
      linear-gradient(160deg, #1D1E25, #121318 72%); }
  &.featured::before { height: 5px; background: ${instagramGradient}; }
  &.featured::after { border-color: rgba(255,255,255,.1); }
  &.featured small { color: rgba(255,255,255,.62); }
  &.featured button { color: rgba(255,255,255,.88); }
  &.featured button[data-hovered] { background: rgba(255,255,255,.1); color: #FFFFFF; }
  &.featured button[data-selected] { background: rgba(214,41,118,.28); color: #FFD7E8; }
  @media (prefers-reduced-motion: reduce) { &, [data-art] { transition: none; } &:hover { transform: none; } }
`
const CardArtWrap = styled.div`position: absolute; top: -34px; right: -34px; width: 190px; height: 190px;
  z-index: 0; pointer-events: none; opacity: .58;
  &.flip { right: auto; left: -34px; transform: scaleX(-1); }
  article:hover &.flip { transform: scaleX(-1) translate(-6px, 6px) scale(1.06) rotate(-2deg); }
  .featured & { opacity: .95; }`
const GhostGlyph = styled.span`position: absolute; right: 10px; bottom: 34px; z-index: 0; pointer-events: none;
  font-family: var(--font-display), serif; font-size: 120px; line-height: 1; font-weight: 700;
  color: var(--cat-bar, ${token.lineStrong}); opacity: .09; user-select: none;
  .featured & { color: #FFFFFF; opacity: .1; }`
const Stamp = styled.span`position: absolute; right: 16px; bottom: 68px; z-index: 1; pointer-events: none;
  transform: rotate(var(--stamp-rot, -7deg));
  font-size: 9.5px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase;
  color: var(--cat-ink, ${token.inkSoft}); border: 1.5px solid currentColor; outline: 1px solid currentColor; outline-offset: 2.5px;
  border-radius: 5px; padding: 3px 7px; opacity: .55; mix-blend-mode: multiply;
  .featured & { color: #FFD7E8; mix-blend-mode: normal; opacity: .8; }`
const SerialNo = styled.span`font-size: 10.5px; font-weight: 700; letter-spacing: .12em; color: ${token.inkFaint};
  font-variant-numeric: tabular-nums; .featured & { color: rgba(255,255,255,.5); }`
const CardMeta = styled.div`display: flex; align-items: center; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; row-gap: 8px;`
const Avatar = styled.span`position: relative; flex: none; width: 40px; height: 40px; border-radius: 50%; padding: 2.5px;
  background: conic-gradient(from 210deg, #FEDA75, #FA7E1E, #D62976, #962FBF, #4F5BD5, #FEDA75);
  box-shadow: 0 6px 14px -6px rgba(214,41,118,.55);
  &::after { content: ''; position: absolute; inset: -5px; border-radius: 50%;
    border: 1.5px dashed var(--cat-bar, ${token.lineStrong}); opacity: .5; transition: transform .6s ease; }
  article:hover &::after { transform: rotate(50deg); }
  @media (prefers-reduced-motion: reduce) { &::after { transition: none; } }
  i { width: 100%; height: 100%; border-radius: 50%; background: ${token.surface}; color: ${token.ink};
      display: flex; align-items: center; justify-content: center; font-style: normal; font-weight: 800; font-size: 15px; }`
const Who = styled.span`flex: 1 1 118px; display: flex; flex-direction: column; min-width: 118px; line-height: 1.3;
  strong { font-size: 14.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  small { font-size: 12px; color: ${token.inkFaint}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }`
const CategoryLabel = styled.span`flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px;
  font-size: 11.5px; font-weight: 750; color: var(--cat-ink, ${token.inkSoft});
  background: var(--cat-bg, #F1F3F6); border-radius: 999px; padding: 5px 10px;
  .featured & { background: rgba(255,255,255,.13); color: #FFFFFF; }`
const FeaturedBadge = styled.span`display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 800;
  letter-spacing: .05em; text-transform: uppercase; color: #FFFFFF; background: ${instagramGradient};
  border-radius: 999px; padding: 4px 10px; margin-bottom: 14px;`
const SeedLabel = styled.span`font-size: 10.5px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: ${token.accentDark};
  background: ${token.accentSoft}; border-radius: 999px; padding: 4px 8px;`
const TimeLabel = styled.span`font-size: 12px; color: ${token.inkFaint}; white-space: nowrap;`
const CardText = styled.p`margin: 0 0 12px; font-size: 16.5px; font-weight: 550; line-height: 1.62; overflow-wrap: anywhere; cursor: pointer;
  .quote & { font-family: var(--font-display), Georgia, serif; font-size: 21px; font-weight: 650; line-height: 1.48; letter-spacing: -.005em; }
  .featured & { font-family: var(--font-display), Georgia, serif; font-size: 22px; font-weight: 650; line-height: 1.5; letter-spacing: -.005em; }`
const Alias = styled.p`margin: 0 0 12px; font-size: 13px; font-weight: 700; color: ${token.inkSoft};`
const CardActions = styled.div`display: flex; align-items: center; flex-wrap: wrap; gap: 2px;
  margin: 4px -8px 2px; padding: 6px 8px; border-radius: 14px;
  background: linear-gradient(90deg, var(--cat-bg, #F7F8FA), transparent 85%);
  .featured & { background: linear-gradient(90deg, rgba(255,255,255,.09), transparent 85%); }`
const ReactionButton = styled(ToggleButton)`
  display: inline-flex; align-items: center; gap: 6px; border: 0; background: none; cursor: pointer;
  border-radius: 999px; padding: 8px 10px; min-height: 38px; font: inherit; font-weight: 600; font-size: 13.5px; color: ${token.inkSoft};
  transition: transform .15s ease, background .15s ease;
  &[data-hovered] { background: #F1F3F6; color: ${token.ink}; }
  &[data-pressed] { transform: scale(.92); }
  &[data-selected] { color: ${token.accentDark}; background: ${token.accentSoft}; }
  &[data-selected] svg { fill: #F9C6DC; color: ${token.accent}; }
  &[data-focus-visible] { outline: 3px solid rgba(214,41,118,.4); outline-offset: 1px; }
`
const TokenChip = styled(Button)`
  border: 0; background: none; color: ${token.accentDark}; font: inherit; font-weight: 700;
  border-radius: 6px; padding: 0 2px; cursor: pointer;
  &[data-focus-visible] { outline: 3px solid rgba(214,41,118,.4); }
`
const Comments = styled.div`margin-top: 12px; border-top: 1px solid ${token.line}; padding-top: 14px; display: flex; flex-direction: column; gap: 10px;`
const CommentBox = styled.div`
  background: #F7F8FA; border: 1px solid ${token.line}; border-radius: 14px; padding: 10px 12px;
  &.reply { margin-left: 20px; }
  .featured & { background: rgba(255,255,255,.07); border-color: rgba(255,255,255,.14); color: #FFFFFF; }
  strong { font-size: 13px; } span { font-size: 11.5px; color: ${token.inkFaint}; margin-left: 6px; }
  p { margin: 3px 0 0; font-size: 14px; line-height: 1.55; overflow-wrap: anywhere; }
`
const CommentForm = styled.div`display: flex; gap: 8px; align-items: stretch;
  > div { flex: 1; }`
const Empty = styled.div`
  text-align: center; padding: 52px 22px; border: 1.5px dashed ${token.lineStrong}; border-radius: 24px;
  background: radial-gradient(circle at 50% 0%, ${token.accentSoft}, ${token.surface} 62%);
  color: ${token.inkSoft}; display: flex; flex-direction: column; align-items: center; gap: 16px;
  p { margin: 0; max-width: 380px; line-height: 1.65; }
  strong { color: ${token.ink}; font-size: 17px; letter-spacing: -.01em; }
`
const EmptyIcon = styled.span`width: 58px; height: 58px; border-radius: 50%; padding: 3px; background: ${instagramGradient};
  i { width: 100%; height: 100%; border-radius: 50%; background: ${token.surface}; color: ${token.accentDark};
      display: flex; align-items: center; justify-content: center; font-style: normal; }`
const Footer = styled.footer`margin-top: 40px; padding-top: 20px; border-top: 1px solid ${token.line};
  color: ${token.inkFaint}; font-size: 13px; line-height: 1.7; max-width: 640px;
  a { color: ${token.accentDark}; font-weight: 700; }`
const BottomNav = styled.nav`
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 45; pointer-events: none;
  padding: 0 14px calc(12px + env(safe-area-inset-bottom));
  > div { pointer-events: auto; max-width: 560px; margin: 0 auto; display: flex; align-items: center;
    justify-content: space-around; gap: 2px; padding: 7px 8px;
    background: rgba(255,255,255,.92); backdrop-filter: blur(18px) saturate(1.5); -webkit-backdrop-filter: blur(18px) saturate(1.5);
    border: 1px solid rgba(213,219,229,.9); border-radius: 26px;
    box-shadow: 0 18px 44px -16px rgba(16,24,40,.34), 0 2px 8px rgba(16,24,40,.08), inset 0 1px 0 #FFFFFF; }
`
const NavGroup = styled(ToggleButtonGroup)`display: contents;`
const NavButton = styled(ToggleButton)`
  flex: 1; border: 0; background: none; cursor: pointer; font: inherit;
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  font-size: 11px; font-weight: 700; color: ${token.inkFaint}; padding: 10px 4px 8px; min-height: 56px;
  &[data-selected] { color: ${token.accentDark}; }
  &[data-focus-visible] { outline: 3px solid rgba(214,41,118,.4); outline-offset: -3px; }
`
const NavLink = styled(Link)`
  flex: 1; text-decoration: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  font-size: 11px; font-weight: 700; color: ${token.inkFaint}; padding: 8px 2px 7px; min-height: 54px; position: relative;
  border-radius: 19px; transition: background .18s ease, color .18s ease, transform .15s ease;
  svg { transition: transform .18s ease; }
  &:active { transform: scale(.95); }
  &.active { color: ${token.accentDark};
    background: linear-gradient(160deg, #FDF0F6, #F7EEFC); box-shadow: inset 0 0 0 1px #F6D9E7; }
  &.active svg { transform: translateY(-1px); color: ${token.accent}; }
  &.active::after { content: ''; position: absolute; bottom: 4px; width: 16px; height: 3px; border-radius: 999px; background: ${instagramGradient}; }
  &:focus-visible { outline: 3px solid rgba(214,41,118,.4); outline-offset: -3px; }
  @media (prefers-reduced-motion: reduce) { &, svg { transition: none; } }
`
const WriteLink = styled(Link)`
  flex: none; width: 56px; height: 56px; margin: -22px 6px 0; border-radius: 20px;
  background: ${instagramGradient}; color: #FFFFFF; text-decoration: none;
  display: flex; align-items: center; justify-content: center;
  border: 3px solid #FFFFFF;
  box-shadow: 0 14px 28px -10px rgba(214,41,118,.7), 0 4px 10px rgba(16,24,40,.14);
  transition: transform .18s ease, filter .18s ease;
  &:active { transform: scale(.94); }
  &.active { filter: saturate(1.18); transform: translateY(-2px); }
  &:focus-visible { outline: 3px solid rgba(214,41,118,.45); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { transition: none; }
`
const LinkButton = styled(Link)`
  display: inline-flex; align-items: center; justify-content: center; gap: 7px; text-decoration: none;
  border: 0; border-radius: 999px; padding: 11px 18px; min-height: 44px;
  background: ${instagramGradient}; color: #FFFFFF; font-weight: 700; font-size: 14.5px;
  box-shadow: 0 8px 20px -8px rgba(214,41,118,.55);
  &:hover { filter: saturate(1.12) brightness(1.03); }
  &:focus-visible { outline: 3px solid rgba(214,41,118,.45); outline-offset: 2px; }
`
const WriteButton = styled(Button)`
  flex: none; width: 52px; height: 52px; margin: 4px 8px; border-radius: 18px;
  border: 0; background: ${instagramGradient}; color: #FFFFFF; cursor: pointer;
  box-shadow: 0 10px 22px -8px rgba(214,41,118,.65);
  display: flex; align-items: center; justify-content: center;
  &[data-focus-visible] { outline: 3px solid rgba(214,41,118,.45); outline-offset: 2px; }
`
const SheetOverlay = styled(ModalOverlay)`
  position: fixed; inset: 0; z-index: 50; background: rgba(17,19,24,.5);
  display: flex; align-items: flex-end; justify-content: center;
  @media (min-width: 720px) { align-items: center; padding: 20px; }
`
const SheetModal = styled(Modal)`
  width: 100%; max-width: 560px; max-height: 94dvh; overflow-y: auto; outline: none;
  background: ${token.surface}; border-radius: 24px 24px 0 0; box-shadow: ${shadowPop};
  @media (min-width: 720px) { border-radius: 24px; }
`
const Sheet = styled(Dialog)`padding: 22px 22px calc(22px + env(safe-area-inset-bottom)); outline: none;
  display: flex; flex-direction: column; gap: 16px;`
const SheetHead = styled.div`display: flex; align-items: center; justify-content: space-between;
  h3 { font-size: 20px; font-weight: 800; letter-spacing: -.02em; margin: 0; }`
const Preview = styled.div`
  position: relative; overflow: hidden;
  background: ${token.surface};
  border: 1px solid ${token.line}; border-radius: 20px; padding: 20px; box-shadow: ${shadowCard};
  &::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 5px; background: ${instagramGradient}; }
  p { margin: 6px 0 10px; font-size: 17px; font-weight: 600; line-height: 1.6; overflow-wrap: anywhere; }
  small { font-size: 13px; font-weight: 600; color: ${token.inkSoft}; }
`
const Note = styled.p`margin: 0; font-size: 12.5px; color: ${token.inkFaint}; line-height: 1.6;`
const ErrorBox = styled.p`margin: 0; background: #FDF0F0; border: 1px solid #F3C2C4; color: ${token.danger}; border-radius: 14px; padding: 11px 14px; font-size: 13.5px; font-weight: 600; line-height: 1.55;`
const SuggestList = styled.div`display: flex; flex-direction: column; border: 1px solid ${token.line}; border-radius: 16px; overflow: hidden; background: ${token.surface}; box-shadow: ${shadowPop};`
const SuggestItem = styled(Button)`
  display: flex; justify-content: space-between; gap: 12px; text-align: left; border: 0; cursor: pointer;
  background: none; padding: 11px 14px; font: inherit; color: ${token.ink};
  & + & { border-top: 1px solid ${token.line}; }
  &[data-hovered] { background: ${token.accentSoft}; }
  small { color: ${token.inkFaint}; }
  &[data-focus-visible] { outline: 3px solid rgba(214,41,118,.4); outline-offset: -3px; }
`
const Swatches = styled(ToggleButtonGroup)`display: flex; gap: 10px; flex-wrap: wrap;`
const Swatch = styled(ToggleButton)`
  width: 38px; height: 38px; border-radius: 50%; cursor: pointer;
  border: 1px solid ${token.lineStrong};
  &[data-selected] { outline: 2.5px solid ${token.accent}; outline-offset: 2px; }
  &[data-focus-visible] { outline: 3px solid rgba(214,41,118,.45); outline-offset: 2px; }
`
const Toast = styled.div`
  position: fixed; left: 18px; right: 18px; margin: 0 auto; width: fit-content; z-index: 60;
  bottom: calc(84px + env(safe-area-inset-bottom)); max-width: calc(100vw - 36px);
  background: ${token.ink}; color: #FFFFFF; font-weight: 600; font-size: 14px;
  padding: 12px 18px; border-radius: 999px; text-align: center; line-height: 1.5; box-shadow: ${shadowPop};
`
const PageMain = styled.main`max-width: 760px; margin: 0 auto; padding: 36px 18px 150px;`
const Panel = styled.section`background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 20px; box-shadow: ${shadowCard}; padding: 20px; margin-bottom: 20px; line-height: 1.7; font-size: 14.5px;
  p { margin: 0 0 12px; } p:last-child { margin-bottom: 0; }
  code { background: #F1F3F6; border: 1px solid ${token.line}; padding: 2px 8px; border-radius: 8px; font-size: 13px; word-break: break-all; }`
const StatusBadge = styled.span`font-size: 11px; font-weight: 800; padding: 4px 9px; border-radius: 999px; background: #E7F6EC; color: #177245;
  &.tahan { background: #FBF3DC; color: #8A6D1F; } &.tolak { background: #FDF0F0; color: ${token.danger}; }`
const CampusGrid = styled.div`display: grid; grid-template-columns: 1fr; gap: 12px; margin-top: 20px;
  @media (min-width: 640px) { grid-template-columns: 1fr 1fr; }`
const CampusCard = styled(Button)`
  text-align: left; background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 18px; box-shadow: ${shadowCard};
  padding: 18px; display: flex; flex-direction: column; gap: 5px; color: ${token.ink}; font: inherit; cursor: pointer;
  transition: box-shadow .22s ease, transform .22s ease;
  &[data-hovered] { box-shadow: ${shadowPop}; transform: translateY(-2px); }
  &[data-focus-visible] { outline: 3px solid rgba(214,41,118,.45); outline-offset: 2px; }
  small { color: ${token.inkFaint}; } span { font-size: 12px; font-weight: 800; color: ${token.accentDark}; }
`
const CampusTop = styled.span`display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; width: 100%;
  > svg { color: ${token.inkFaint}; flex: none; margin-top: 4px; }`
const Monogram = styled.i`flex: none; width: 44px; height: 44px; border-radius: 14px; font-style: normal;
  display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 17px;
  background: var(--mono-bg); color: var(--mono-ink); margin-bottom: 8px;`
const CountPill = styled.span`align-self: flex-start; background: ${token.accentSoft}; border-radius: 999px; padding: 4px 10px; margin-top: 6px;`
const RuleRow = styled.div`display: flex; gap: 14px; padding: 16px 0; border-top: 1px solid ${token.line};
  &:first-of-type { border-top: 0; padding-top: 4px; }
  p { margin: 0; }`
const RuleIcon = styled.span`flex: none; width: 40px; height: 40px; border-radius: 13px;
  background: var(--mono-bg, ${token.accentSoft}); color: var(--mono-ink, ${token.accentDark});
  display: inline-flex; align-items: center; justify-content: center;`
const SharePreview = styled.div`
  margin: 0 auto; border-radius: 20px; overflow: hidden; background: ${token.surface};
  border: 1px solid ${token.line}; box-shadow: ${shadowPop}; display: flex; align-items: center; justify-content: center;
  &.story { width: min(262px, 72vw); aspect-ratio: 9/16; }
  &.square { width: min(360px, 86vw); aspect-ratio: 1/1; }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
  p { color: ${token.inkFaint}; font-weight: 600; }
`
const FilterNote = styled.div`display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;
  background: ${token.accentSoft}; border: 1px solid #F6D9E7; border-radius: 16px; padding: 12px 16px; margin-bottom: 18px; font-size: 14px;`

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

function CategoryPill({ category }: { category: Category }) {
  const theme = CATEGORY_THEME[category]
  const Icon = theme.Icon
  return <CategoryLabel><Icon size={13} aria-hidden="true" />{category}</CategoryLabel>
}

type ConfirmRequest = {
  title: string; body: string; confirmLabel: string; danger?: boolean
  onConfirm: () => void | Promise<void>
}
function confirmAction(request: ConfirmRequest) {
  window.dispatchEvent(new CustomEvent('unsaid-confirm', { detail: request }))
}
const DangerButton = styled(Button)`
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: 1;
  border: 0; border-radius: 999px; padding: 12px 22px; min-height: 46px;
  background: ${token.danger}; color: #FFFFFF; font: inherit; font-weight: 700; font-size: 15px; cursor: pointer;
  box-shadow: 0 8px 20px -8px rgba(192,38,44,.55);
  &[data-hovered] { filter: brightness(1.06); }
  &[data-disabled] { opacity: .55; cursor: default; }
  &[data-focus-visible] { outline: 3px solid rgba(192,38,44,.4); outline-offset: 2px; }
`
const ConfirmIcon = styled.span`width: 52px; height: 52px; border-radius: 17px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: ${token.accentSoft}; color: ${token.accentDark};
  &.danger { background: #FDF0F0; color: ${token.danger}; }`
const RelatedCard = styled(Link)`display: block; text-decoration: none; color: inherit;
  background: ${token.surface}; border: 1px solid ${token.line}; border-left: 4px solid var(--cat-bar, ${token.lineStrong});
  border-radius: 16px; padding: 15px 17px; box-shadow: ${shadowCard};
  transition: box-shadow .2s ease, transform .2s ease;
  &:hover { box-shadow: ${shadowPop}; transform: translateY(-2px); }
  p { margin: 8px 0 6px; font-size: 15px; font-weight: 600; line-height: 1.55;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  small { color: ${token.inkFaint}; font-weight: 600; }`
const DetailMeta = styled.div`display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 14px 0 20px;
  > span { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 650;
    color: ${token.inkSoft}; background: ${token.surface}; border: 1px solid ${token.line};
    border-radius: 999px; padding: 6px 12px; }`
const SkeletonCard = styled.div`background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 22px;
  padding: 24px; box-shadow: ${shadowCard};
  .line { border-radius: 8px; margin-bottom: 12px;
    background: linear-gradient(100deg, #EEF0F3 40%, #F7F8FA 50%, #EEF0F3 60%); background-size: 200% 100%;
    animation: unsaid-shimmer 1.4s ease-in-out infinite; }
  @keyframes unsaid-shimmer { from { background-position: 120% 0; } to { background-position: -80% 0; } }
  @media (prefers-reduced-motion: reduce) { .line { animation: none; } }`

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
  const sentinelRef = useRef<HTMLDivElement>(null)
  const intersection = useIntersection(sentinelRef as React.RefObject<HTMLElement>, { rootMargin: '240px' })
  const [, copyToClipboard] = useCopyToClipboard()
  const [savedAlias, setSavedAlias] = useLocalStorage('unsaid-alias', '')
  const [savedDraft, setSavedDraft] = useLocalStorage('unsaid-draft', '')
  const [deviceId] = useLocalStorage('unsaid-device-id', '')
  const [notifState, setNotifState] = useState<'idle' | 'aktif' | 'ditolak' | 'belum-dikonfigurasi' | 'tidak-didukung'>('idle')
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
  const [suggestions, setSuggestions] = useState<{ value: string; label: string; detail: string; kind: string }[]>([])
  useEffect(() => {
    const match = watched.text.match(/([@#])([A-Za-z0-9_.]{0,30})$/)
    if (!match) { setSuggestions([]); return }
    const kind = match[1] === '@' ? 'mention' : 'hashtag'
    const local = kind === 'hashtag'
      ? [...new Set(board.items.flatMap((i) => [...i.text.matchAll(/#([A-Za-z0-9_]{2,30})/g)].map((m) => m[1].toLowerCase())))]
          .filter((t) => t.startsWith(match[2].toLowerCase())).slice(0, 5)
          .map((t) => ({ value: t, label: `#${t}`, detail: 'hashtag populer', kind }))
      : [...new Set(board.items.map((i) => i.alias).filter((a) => a !== 'Anonim'))]
          .filter((a) => a.toLowerCase().startsWith(match[2].toLowerCase())).slice(0, 5)
          .map((a) => ({ value: a.replace(/\s+/g, '_'), label: `@${a.replace(/\s+/g, '_')}`, detail: 'nama samaran', kind }))
    const manual = kind === 'mention' && isValidInstagramUsername(match[2])
      ? [{ value: match[2], label: `@${match[2]}`, detail: 'Mention Instagram', kind: 'instagram' }] : []
    setSuggestions([...local, ...manual])
    fetch(`/api/suggest?type=${kind}&q=${encodeURIComponent(match[2])}`).then((r) => r.json())
      .then((d) => { if (d.suggestions?.length) setSuggestions([...d.suggestions.map((x: any) => ({ ...x, kind })), ...manual]) }).catch(() => {})
    if (kind === 'mention') {
      fetch(`/api/suggest?type=instagram&q=${encodeURIComponent(match[2])}`).then((r) => r.json())
        .then((d) => {
          if (d.suggestions?.length) setSuggestions((prev) => [
            ...prev.filter((x) => x.kind !== 'instagram'),
            ...d.suggestions.map((x: any) => ({ ...x, kind: 'instagram' })),
          ])
        }).catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watched.text])
  const applySuggestion = (value: string, kind: string) => {
    const prefix = kind === 'hashtag' ? '#' : '@'
    form.setValue('text', watched.text.replace(/([@#])([A-Za-z0-9_.]{0,30})$/, `${prefix}${value} `))
    if (kind === 'instagram') {
      const current = form.getValues('instagramMentions') || []
      if (!current.includes(value.toLowerCase())) form.setValue('instagramMentions', [...current, value.toLowerCase()].slice(0, 5))
    }
    setSuggestions([])
  }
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
    const { enableNotifications } = await import('../../infrastructure/firebase-notifications')
    const result = await enableNotifications(deviceId || 'device')
    setNotifState(result)
    ui.showToast(
      result === 'aktif' ? 'Notifikasi Unsaid aktif di perangkat ini.'
        : result === 'ditolak' ? 'Izin notifikasi ditolak. Bisa diubah di pengaturan browser.'
        : result === 'belum-dikonfigurasi' ? 'Notifikasi Firebase belum terhubung ke project-nya.'
        : 'Browser ini belum mendukung notifikasi web.',
    )
  }

  const composerInner = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
    <ChipRow aria-label="Kategori" selectionMode="single" disallowEmptySelection style={{ marginTop: 8, marginBottom: 0 }}
      selectedKeys={[watched.category]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k) form.setValue('category', k as Category) }}>
      {CATEGORIES.map((c) => <Chip key={c} id={c}>{c}</Chip>)}
    </ChipRow>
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
    <Send size={16} /> {board.submitting ? 'Memeriksa moderasi…' : 'Tempel ke Papan'}
  </PrimaryButton>
  <Note style={{ textAlign: 'center' }}>Moderasi AI server-side + filter lokal, batas {MAX_CONFESSION_LENGTH} karakter, jeda 30 detik. Yang meragukan masuk antrean. Draf tersimpan otomatis di perangkat ini.</Note>
  {watched.text.trim() && (
    <QuietButton style={{ alignSelf: 'center', color: token.danger }} onPress={() => confirmAction({
      title: 'Buang draf ini?', body: 'Teks pengakuan yang sedang kamu tulis akan dihapus dari perangkat ini dan tidak bisa dikembalikan.',
      confirmLabel: 'Ya, buang draf', danger: true,
      onConfirm: () => { form.setValue('text', ''); setSavedDraft(''); ui.showToast('Draf dibuang.') },
    })}><Trash2 size={14} /> Buang draf</QuietButton>
  )}
</form>
    </div>
  )

  return (
    <App>
      <TopBar><Wrap>
        <MastRow>
          <Link href="/" style={{ textDecoration: 'none', color: 'inherit' }}><Brand><i>U</i>Unsaid</Brand></Link>
          <LinkButton href="/write"><PenLine size={16} /> Tulis</LinkButton>
        </MastRow>
      </Wrap></TopBar>

      <motion.div key={pathname} initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}>
      {(view === 'board' || view === 'campus-detail') && (<>
        {view === 'board' && <Wrap><Hero>
          <HeroGrid>
            <div>
              <Eyebrow>Pengakuan anonim · moderasi ketat</Eyebrow>
              <H1>Tulis yang selama ini cuma kamu <em>simpan sendiri.</em></H1>
              <Lead>Tempel pengakuan atau curhatanmu di papan. Orang lain bisa memberi hati, peluk, tawa, dan komentar — semuanya tanpa nama.</Lead>
              <Row>
                <PrimaryButton onPress={() => ui.setComposerOpen(true)}><PenLine size={17} /> Tempel Pengakuan</PrimaryButton>
                <GhostButton onPress={() => boardRef.current?.scrollIntoView({ behavior: 'smooth' })}>Lihat Papan <ChevronDown size={17} /></GhostButton>
              </Row>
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
            <QuietButton onPress={turnOnNotifications}>
              <Bell size={15} /> {notifState === 'aktif' ? 'Notifikasi aktif' : 'Aktifkan notifikasi pengakuan baru'}
            </QuietButton>
          </Row>
          
        </Hero></Wrap>}

        <Wrap><Main ref={boardRef}>
          <SectionEyebrow>{view === 'campus-detail' ? 'Papan kampus' : 'Papan pengakuan'}</SectionEyebrow>
          <H2>{view === 'campus-detail' ? (ui.campusFilter || 'Papan Kampus') : 'Papan hari ini'}</H2>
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
          <ChipRow aria-label="Kategori cepat" selectionMode="single" disallowEmptySelection
            selectedKeys={[ui.filter]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k) ui.setFilter(k as typeof ui.filter) }}>
            <Chip id="Semua">Semua</Chip>
            {CATEGORIES.map((c) => {
              const Icon = CATEGORY_THEME[c].Icon
              return <Chip key={c} id={c}><Icon size={15} style={{ color: CATEGORY_THEME[c].bar }} />{c}</Chip>
            })}
          </ChipRow>
          {ui.campusFilter && (
            <FilterNote>
              <span>Papan campus: <strong>{ui.campusFilter}</strong></span>
              <QuietButton onPress={() => ui.setCampusFilter('')}><X size={14} /> Semua kampus</QuietButton>
            </FilterNote>
          )}

          {board.visible.length === 0 ? (
            <Empty>
              <EmptyIcon aria-hidden="true"><i><SearchX size={26} /></i></EmptyIcon>
              <strong>Belum ada kartu yang cocok</strong>
              <p>Coba kata lain, longgarkan filternya, atau tempel pengakuan pertamamu di papan ini.</p>
              <PrimaryButton onPress={() => ui.setComposerOpen(true)}><PenLine size={16} /> Tulis Pengakuan</PrimaryButton>
            </Empty>
          ) : (
            <Masonry>
              {board.visible.map((item, index) => (
                <ConfessionCard key={item.id} index={index} item={item} reactedKeys={board.reacted[item.id] || []}
                  onReact={board.react} onReport={board.report} onShare={setShareItem} onComment={board.comment}
                  onDetail={(item) => router.push(`/confessions/${item.id}`)} onCampus={(name) => { ui.setCampusFilter(name); router.push('/') }} />
              ))}
            </Masonry>
          )}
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
      {view === 'me' && <MyConfessionsPage deviceId={board.myDeviceId} onShare={setShareItem} showToast={ui.showToast} />}
      {view === 'campuses' && <CampusesPage items={board.items} onPick={(k) => router.push(`/campuses/${k.id}`)} />}
      {view === 'rules' && <InfoPage kind="rules" />}
      {view === 'about' && <InfoPage kind="about" />}
      {view === 'explore' && (
        <PageMain>
          <SectionEyebrow>Jelajah</SectionEyebrow>
          <H2>Jelajah Satu-Satu</H2>
          <Sub>Satu kartu sekali tampil, tanpa scroll tanpa ujung.</Sub>
          {explore ? <>
            <Preview style={{ ['--card-color' as string]: explore.color }}>
              <p>{explore.text}</p>
              <small>{explore.alias} · {explore.category}{explore.campus ? ` · ${explore.campus}` : ''}</small>
            </Preview>
            <Row style={{ marginTop: 18 }}>
              <PrimaryButton onPress={randomCard}>Kartu Berikutnya</PrimaryButton>
              <GhostButton onPress={() => setShareItem(explore)}>Bagikan sebagai Gambar</GhostButton>
              <GhostButton onPress={() => router.push(`/confessions/${explore.id}`)}>Buka Detail</GhostButton>
            </Row>
          </> : <Note>Memuat kartu…</Note>}
        </PageMain>
      )}
      {view === 'detail' && (
        <PageMain>
          <SectionEyebrow>Pengakuan</SectionEyebrow>
          <H2>Detail Pengakuan</H2>
          <Sub><QuietButton onPress={() => router.back()}>← Kembali ke papan</QuietButton></Sub>
          {detailLoading && !detail ? (
            <SkeletonCard aria-label="Memuat pengakuan">
              <div className="line" style={{ width: '34%', height: 14 }} />
              <div className="line" style={{ width: '94%', height: 24 }} />
              <div className="line" style={{ width: '82%', height: 24 }} />
              <div className="line" style={{ width: '56%', height: 24, marginBottom: 0 }} />
            </SkeletonCard>
          ) : detail ? <>
            <ConfessionCard item={detail} forceVariant="featured" defaultOpen reactedKeys={board.reacted[detail.id] || []}
              onReact={board.react} onReport={board.report} onShare={setShareItem} onComment={board.comment}
              onDetail={() => {}} onCampus={(name) => { ui.setCampusFilter(name); router.push('/') }} />
            <DetailMeta>
              <span><Clock3 size={14} /> {new Date(detail.at).toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB</span>
              <span>{detail.category}</span>
              {detail.campus && <span><GraduationCap size={14} /> {detail.campus}</span>}
              {(detail.instagramMentions || []).map((username) => (
                <span key={username}>IG @{username}</span>
              ))}
              {[...detail.text.matchAll(/#([A-Za-z0-9_]{2,30})/g)].map((m) => (
                <span key={m[1]}>#{m[1]}</span>
              ))}
            </DetailMeta>
            <Row>
              <PrimaryButton onPress={() => setShareItem(detail)}><Share2 size={16} /> Bagikan sebagai Gambar</PrimaryButton>
              <GhostButton onPress={async () => {
                await copyToClipboard(`${window.location.origin}/confessions/${detail.id}`)
                ui.showToast('Tautan langsung pengakuan disalin.')
              }}>Salin Tautan Langsung</GhostButton>
              <GhostButton onPress={randomCard}><Shuffle size={15} /> Pengakuan Acak</GhostButton>
            </Row>
            {(() => {
              const related = board.items
                .filter((i) => i.id !== detail.id && (i.category === detail.category || (detail.campus && i.campus === detail.campus)))
                .slice(0, 3)
              if (!related.length) return null
              return (
                <section style={{ marginTop: 38 }}>
                  <SectionEyebrow>Masih satu rasa</SectionEyebrow>
                  <H2 style={{ fontSize: 24 }}>Pengakuan terkait</H2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
                    {related.map((item) => (
                      <RelatedCard key={item.id} prefetch href={`/confessions/${item.id}`}
                        style={{ ['--cat-bar' as string]: CATEGORY_THEME[item.category].bar, ['--cat-bg' as string]: CATEGORY_THEME[item.category].bg, ['--cat-ink' as string]: CATEGORY_THEME[item.category].ink }}>
                        <CategoryPill category={item.category} />
                        <p>{item.text}</p>
                        <small>{item.alias} · {formatDistanceToNow(item.at, { addSuffix: true, locale: localeId })}</small>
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

      <BottomNav aria-label="Navigasi utama"><div>
        <NavLink prefetch href="/" className={pathname === '/' ? 'active' : ''}><Home size={20} /><span>Papan</span></NavLink>
        <NavLink prefetch href="/campuses" className={pathname.startsWith('/campuses') ? 'active' : ''}><GraduationCap size={20} /><span>Kampus</span></NavLink>
        <WriteLink prefetch href="/write" aria-label="Tulis pengakuan" className={pathname === '/write' ? 'active' : ''}><PenLine size={22} /></WriteLink>
        <NavLink prefetch href="/me" className={pathname === '/me' ? 'active' : ''}><UserRound size={20} /><span>Saya</span></NavLink>
        <NavLink prefetch href="/rules" className={pathname === '/rules' || pathname === '/about' ? 'active' : ''}><ScrollText size={20} /><span>Aturan</span></NavLink>
      </div></BottomNav>

      {/* Composer dialog dari papan; halaman penuh ada di /write */}
      <SheetOverlay isOpen={ui.composerOpen} onOpenChange={ui.setComposerOpen} isDismissable>
        <SheetModal><Sheet aria-label="Tempel pengakuan">
          <SheetHead><Heading slot="title">Tempel pengakuan</Heading>
            <IconButton aria-label="Tutup" onPress={() => ui.setComposerOpen(false)}><X size={20} /></IconButton></SheetHead>
          {composerInner}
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
            downloadBlob(await (await loadShareImage())(shareItem, shareFormat))
            ui.showToast('Gambar PNG diunduh.')
          }}>Unduh PNG</GhostButton>
          <Note style={{ textAlign: 'center' }}>Gambar 1080px, tajam untuk WA Story, status, dan feed sosial.</Note>
        </Sheet></SheetModal>
      </SheetOverlay>

      <SheetOverlay isOpen={!!confirm} onOpenChange={(open) => { if (!open && !confirmBusy) setConfirm(null) }} isDismissable={!confirmBusy}>
        <SheetModal><Sheet aria-label={confirm?.title || 'Konfirmasi'}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <ConfirmIcon className={confirm?.danger ? 'danger' : ''} aria-hidden="true">
              {confirm?.danger ? <Trash2 size={24} /> : <ShieldCheck size={24} />}
            </ConfirmIcon>
            <div>
              <Heading slot="title" style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-.02em', margin: '2px 0 8px' }}>{confirm?.title}</Heading>
              <p style={{ margin: 0, color: token.inkSoft, fontSize: 14.5, lineHeight: 1.65 }}>{confirm?.body}</p>
            </div>
          </div>
          <Row style={{ flexWrap: 'nowrap' }}>
            <GhostButton style={{ flex: 1 }} isDisabled={confirmBusy} onPress={() => setConfirm(null)}>Batal</GhostButton>
            {confirm?.danger
              ? <DangerButton isDisabled={confirmBusy} onPress={async () => {
                  setConfirmBusy(true)
                  try { await confirm.onConfirm() } finally { setConfirmBusy(false); setConfirm(null) }
                }}>{confirmBusy ? 'Memproses…' : confirm.confirmLabel}</DangerButton>
              : <PrimaryButton style={{ flex: 1 }} isDisabled={confirmBusy} onPress={async () => {
                  if (!confirm) return
                  setConfirmBusy(true)
                  try { await confirm.onConfirm() } finally { setConfirmBusy(false); setConfirm(null) }
                }}>{confirmBusy ? 'Memproses…' : confirm?.confirmLabel}</PrimaryButton>}
          </Row>
        </Sheet></SheetModal>
      </SheetOverlay>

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

function ConfessionCard({ item, index = 0, forceVariant, defaultOpen = false, reactedKeys, onReact, onReport, onShare, onComment, onCampus, onDetail }: {
  index?: number
  forceVariant?: 'featured' | 'quote'
  defaultOpen?: boolean
  item: Confession
  reactedKeys: ReactionKey[]
  onReact: (id: string, key: ReactionKey) => void
  onReport: (id: string) => void
  onShare: (item: Confession) => void
  onComment: (id: string, alias: string, text: string, parentId?: string) => boolean
  onCampus: (name: string) => void
  onDetail: (item: Confession) => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [commentText, setCommentText] = useState('')
  const [commentAlias, setCommentAlias] = useLocalStorage('unsaid-alias', '')
  const [replyTo, setReplyTo] = useState<string | undefined>(undefined)
  const sendComment = () => {
    if (commentText.trim().length >= 2 && onComment(item.id, commentAlias || '', commentText.trim(), replyTo)) {
      setCommentText(''); setReplyTo(undefined)
    }
  }
  const reduceMotion = useReducedMotion()
  const theme = CATEGORY_THEME[item.category]
  const seed = hashSeed(item.id)
  const variant = forceVariant || (index % 8 === 0 ? 'featured' : (item.text.length <= 95 || seed % 3 === 0) ? 'quote' : '')
  const serial = String(seed % 10000).padStart(4, '0')
  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0 }}
      whileInView={{ opacity: 1 }} viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: reduceMotion ? 0 : 0.28, delay: reduceMotion ? 0 : Math.min(index % 6, 5) * 0.04, ease: 'easeOut' }}>
    <Card className={variant} style={{ ['--card-color' as string]: item.color, ['--cat-bg' as string]: theme.bg, ['--cat-ink' as string]: theme.ink, ['--cat-bar' as string]: theme.bar, ['--orb-x' as string]: `${72 + (seed % 24)}%`, ['--stamp-rot' as string]: `${-9 + (seed % 7)}deg` }}>
      <CardArtWrap data-art aria-hidden="true" className={seed % 2 ? 'flip' : ''}>
        <CardArt seedText={item.id} color={theme.bar} dark={variant === 'featured'} />
      </CardArtWrap>
      <GhostGlyph data-art aria-hidden="true">”</GhostGlyph>
      <Stamp data-art aria-hidden="true">{item.category.split('/')[0]}</Stamp>
      {variant === 'featured' && <FeaturedBadge><Flame size={12} /> Paling terasa</FeaturedBadge>}
      <CardMeta>
        <Avatar aria-hidden="true"><i>{(item.alias || 'A').trim().charAt(0).toUpperCase()}</i></Avatar>
        <Who><strong>{item.alias}</strong><small>{formatDistanceToNow(item.at, { addSuffix: true, locale: localeId })} · <SerialNo>No. {serial}</SerialNo></small></Who>
        {item.seed && <SeedLabel>Contoh</SeedLabel>}
        <CategoryPill category={item.category} />
      </CardMeta>
      {variant === 'quote' && <Quote size={22} aria-hidden="true" style={{ color: theme.bar, marginBottom: 8 }} />}
      <CardText onClick={() => onDetail(item)}>
        <RichText text={item.text} onToken={(t) => window.dispatchEvent(new CustomEvent('unsaid-token', { detail: t }))} />
      </CardText>
      {item.campus && <div style={{ marginBottom: 12 }}><QuietButton onPress={() => onCampus(item.campus as string)}>{item.campus}</QuietButton></div>}
      {(item.instagramMentions || []).length > 0 && (
        <Row style={{ marginBottom: 12, gap: 8 }}>
          {(item.instagramMentions || []).map((username) => (
            <a key={username} href={`https://www.instagram.com/${username}/`} target="_blank" rel="noreferrer"
              style={{ fontSize: 13, fontWeight: 700, color: 'inherit' }}>IG @{username}</a>
          ))}
        </Row>
      )}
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
          <IconButton aria-label="Laporkan kartu" onPress={() => confirmAction({
            title: 'Laporkan pengakuan ini?',
            body: 'Laporanmu anonim. Kartu yang dilaporkan 3 perangkat berbeda otomatis disembunyikan dari papan dan ditinjau moderasi.',
            confirmLabel: 'Ya, laporkan',
            onConfirm: () => onReport(item.id),
          })}><Flag size={15} /></IconButton>
        </span>
      </CardActions>
      {open && (
        <motion.div initial={reduceMotion ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.22 }}>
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
        </motion.div>
      )}
    </Card>
    </motion.div>
  )
}

function MyConfessionsPage({ deviceId, onShare, showToast }: {
  deviceId: string; onShare: (item: Confession) => void; showToast: (t: string) => void
}) {
  const [mine, setMine] = useState<Confession[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState('')
  const [editText, setEditText] = useState('')
  const [replyText, setReplyText] = useState<Record<string, string>>({})
  const [recovery] = useLocalStorage('unsaid-recovery-code', '')
  const [claimCode, setClaimCode] = useState('')
  const [igBusy, setIgBusy] = useState('')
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
  return (
    <PageMain>
      <SectionEyebrow>Akun perangkat</SectionEyebrow>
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
        : mine.length === 0 ? <Empty><EmptyIcon aria-hidden="true"><i><PenLine size={24} /></i></EmptyIcon><strong>Belum ada pengakuanmu</strong><p>Tempel pengakuan pertamamu dari tombol tulis di bawah, lalu kelola semuanya dari halaman ini.</p></Empty>
        : mine.map((item) => (
          <Card key={item.id} style={{ ['--card-color' as string]: item.color, ['--cat-bg' as string]: CATEGORY_THEME[item.category].bg, ['--cat-ink' as string]: CATEGORY_THEME[item.category].ink, ['--cat-bar' as string]: CATEGORY_THEME[item.category].bar }}>
            <CardMeta>
              <Avatar aria-hidden="true"><i>{(item.alias || 'A').trim().charAt(0).toUpperCase()}</i></Avatar>
              <Who><strong>{item.alias}</strong><small>{formatDistanceToNow(item.at, { addSuffix: true, locale: localeId })}</small></Who>
              <StatusBadge className={item.status}>{item.status === 'lolos' ? 'Tampil' : item.status === 'tahan' ? 'Antrean moderasi' : 'Ditolak'}</StatusBadge>
              <CategoryPill category={item.category} />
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
            <Alias>— {item.alias}{item.campus ? ` · ${item.campus}` : ''}</Alias>
            <CardActions>
              {REACTIONS.map(({ key, label, Icon }) => (
                <span key={key} aria-label={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 10px', fontWeight: 600, fontSize: 13.5, color: token.inkSoft }}>
                  <Icon size={17} /> {item.reactions[key]}
                </span>
              ))}
              <IconButton onPress={() => onShare(item)}><Share2 size={16} /> Gambar</IconButton>
              {item.status === 'lolos' && (item.igMediaId
                ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 10px', fontWeight: 700, fontSize: 13.5 }}>Sudah di Instagram</span>
                : <IconButton isDisabled={igBusy === item.id} onPress={() => confirmAction({
                    title: 'Posting ke Instagram?',
                    body: 'Pengakuan ini akan diposting sebagai gambar ke @unsaid.official.menfess dan bisa dilihat publik. Mention Instagram di pengakuanmu ikut dimention di caption.',
                    confirmLabel: 'Ya, posting ke IG',
                    onConfirm: () => postToInstagram(item),
                  })}>
                    {igBusy === item.id ? 'Memposting…' : 'Posting ke IG'}
                  </IconButton>)}
              <IconButton onPress={() => { setEditing(item.id); setEditText(item.text) }}>Edit</IconButton>
              <span style={{ marginLeft: 'auto' }}>
                <IconButton aria-label="Hapus pengakuan" onPress={() => confirmAction({
                  title: 'Hapus pengakuan ini?',
                  body: 'Pengakuan, reaksi, dan komentarnya akan hilang dari papan dan tidak bisa dikembalikan.',
                  confirmLabel: 'Ya, hapus', danger: true,
                  onConfirm: async () => {
                    const res = await fetch(`/api/posts/${item.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' })
                    showToast((await res.json()).ok ? 'Pengakuan dihapus.' : 'Gagal menghapus pengakuan.')
                    load()
                  },
                })}><Trash2 size={15} /> Hapus</IconButton>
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
                    {c.ownerId === deviceId && <IconButton aria-label="Hapus komentar" onPress={() => confirmAction({
                      title: 'Hapus komentar ini?', body: 'Komentar akan hilang dan tidak bisa dikembalikan.',
                      confirmLabel: 'Ya, hapus', danger: true,
                      onConfirm: async () => {
                        await fetch(`/api/comments/${c.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' })
                        showToast('Komentar dihapus.'); load()
                      },
                    })}><Trash2 size={15} /></IconButton>}
                  </CommentForm>
                </CommentBox>
              ))}
            </Comments>
          </Card>
        ))}
    </PageMain>
  )
}

function CampusesPage({ items, onPick }: { items: Confession[]; onPick: (k: { id: string; name: string }) => void }) {
  const [list, setList] = useState<{ id: string; name: string; abbreviation: string; province: string; city: string; group: string }[]>([])
  const [q, setQ] = useState('')
  useEffect(() => { import('../../data/campuses.json').then((m) => setList(m.default.campuses)) }, [])
  const counts = new Map<string, number>()
  items.forEach((i) => { if (i.campus) counts.set(i.campus, (counts.get(i.campus) || 0) + 1) })
  const shown = list.filter((k) => !q || `${k.name} ${k.abbreviation} ${k.city} ${k.province}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <PageMain>
      <SectionEyebrow>Kampus Indonesia</SectionEyebrow>
      <H2>Papan Kampus</H2>
      <Sub>Pilih kampus untuk melihat pengakuan dari kampus itu. Data kampus berbasis PDDikti.</Sub>
      <SearchBox aria-label="Cari kampus" value={q} onChange={setQ}>
        <Search size={17} />
        <TextInput placeholder="Cari kampus, kota, provinsi…" />
        {q && <IconButton aria-label="Hapus pencarian" onPress={() => setQ('')}><X size={15} /></IconButton>}
      </SearchBox>
      <CampusGrid>
        {shown.map((k, i) => {
          const themes = Object.values(CATEGORY_THEME)
          const theme = themes[[...k.name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % themes.length]
          return (
          <CampusCard key={k.id} onPress={() => onPick(k)}>
            <CampusTop>
              <Monogram aria-hidden="true" style={{ ['--mono-bg' as string]: theme.bg, ['--mono-ink' as string]: theme.ink }}>
                {(k.abbreviation || k.name).trim().charAt(0).toUpperCase()}
              </Monogram>
              <ArrowUpRight size={18} aria-hidden="true" />
            </CampusTop>
            <strong>{k.name}</strong>
            <small>{k.group} · {k.city}{k.city ? ', ' : ''}{k.province}</small>
            <CountPill>{counts.get(k.name) || 0} pengakuan di papan</CountPill>
          </CampusCard>
          )
        })}
      </CampusGrid>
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
          <RuleRow><RuleIcon style={{ ['--mono-bg' as string]: '#FDF0F6', ['--mono-ink' as string]: '#B91C5C' }}><HeartHandshake size={19} /></RuleIcon>
            <p><strong>Jaga orang lain.</strong> Jangan tulis nama lengkap, alamat, nomor telepon, atau data pribadi siapa pun. Fitnah, doxing, pelecehan, ancaman, dan spam ditahan atau ditolak moderasi.</p></RuleRow>
          <RuleRow><RuleIcon style={{ ['--mono-bg' as string]: '#EEF2FB', ['--mono-ink' as string]: '#4059A8' }}><ShieldCheck size={19} /></RuleIcon>
            <p><strong>Moderasi berlapis dan ketat.</strong> Pengakuan dan komentar dinilai AI dan filter lokal sebelum tampil. Yang meragukan masuk antrean, tidak tampil, dan tidak diposting ke Instagram. Kartu yang dilaporkan 3 perangkat berbeda otomatis disembunyikan.</p></RuleRow>
          <RuleRow><RuleIcon style={{ ['--mono-bg' as string]: '#FFF4E8', ['--mono-ink' as string]: '#9A5B13' }}><Scale size={19} /></RuleIcon>
            <p><strong>Dilarang dan ditolak:</strong> ujaran kebencian berbasis suku, agama, ras, antargolongan, atau identitas; ancaman kekerasan; pelecehan dan perundungan terarah; menyebar data pribadi orang lain; fitnah dan tuduhan menyebut nama orang; konten seksual melibatkan anak; dorongan bunuh diri atau menyakiti diri; penipuan; spam; dan ajakan melakukan tindak kriminal. Papan ini taat hukum Indonesia, termasuk UU ITE dan perlindungan data pribadi.</p></RuleRow>
          <RuleRow><RuleIcon style={{ ['--mono-bg' as string]: '#EAF6EF', ['--mono-ink' as string]: '#177245' }}><Smartphone size={19} /></RuleIcon>
            <p><strong>Satu HP satu ID.</strong> Akunmu terikat perangkat lewat sidik jari browser. Hapus cookie tidak mengubah ID, ganti browser di HP yang sama diantisipasi pemetaan sidik jari. Simpan kode pemulihan di halaman Saya untuk klaim yang pasti, karena browser membatasi sinyal demi privasi.</p></RuleRow>
          <RuleRow><RuleIcon style={{ ['--mono-bg' as string]: '#F1EEFA', ['--mono-ink' as string]: '#5B4B9E' }}><Heart size={19} /></RuleIcon>
            <p><strong>Butuh bantuan?</strong> Bila kamu sedang tertekan, cerita ke orang terdekat atau tenaga profesional. Papan ini tempat curhat, bukan pengganti bantuan darurat.</p></RuleRow>
        </> : <>
          <RuleRow><RuleIcon style={{ ['--mono-bg' as string]: '#FDF0F6', ['--mono-ink' as string]: '#B91C5C' }}><MessagesSquare size={19} /></RuleIcon>
            <p><strong>Unsaid — tulis yang tak terucap.</strong> Papan pengakuan anonim: tempel, beri reaksi, komentar, lalu bagikan sebagai gambar ke WA dan sosial.</p></RuleRow>
          <RuleRow><RuleIcon style={{ ['--mono-bg' as string]: '#EEF2FB', ['--mono-ink' as string]: '#4059A8' }}><ShieldCheck size={19} /></RuleIcon>
            <p>Dibangun dengan Next.js, React Aria, Emotion, Neon, moderasi AI Bynara, dan notifikasi Firebase. Data kampus berbasis PDDikti.</p></RuleRow>
          <RuleRow><RuleIcon style={{ ['--mono-bg' as string]: '#EAF6EF', ['--mono-ink' as string]: '#177245' }}><UserRound size={19} /></RuleIcon>
            <p>Pengakuanmu bisa dikelola di halaman Saya: edit, hapus, balas komentar, dan lihat status moderasinya.</p></RuleRow>
        </>}
      </Panel>
    </PageMain>
  )
}
