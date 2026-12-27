'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Bell, ChevronDown, Clock3, Flame, Flag, GraduationCap, Home, Info, MessageCircle, PenLine, Pin, ScrollText, Trash2, UserRound,
  Search, Send, Share2, ShieldCheck, TrendingUp, X,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { formatDistanceToNow } from 'date-fns'
import { id as localeId } from 'date-fns/locale'
import { useCopyToClipboard, useIntersection, useLocalStorage, useMedia } from 'react-use'
import {
  CATEGORIES, CARD_COLORS, MAX_CONFESSION_LENGTH,
  type Category, type Confession, type ReactionKey,
} from '../../domain/confession'
import { enableNotifications, firebaseConfigured } from '../../infrastructure/firebase-notifications'
import { claimWithCode } from '../../infrastructure/device-identity'
import { useBoard } from '../hooks/use-board'
import { CATEGORY_EMOJI, REACTION_EMOJI, renderShareImage, type ShareFormat } from '../share-image'

const REACTIONS: { key: ReactionKey; label: string; emoji: string }[] = [
  { key: 'hati', label: 'Hati', emoji: REACTION_EMOJI.hati },
  { key: 'peluk', label: 'Peluk', emoji: REACTION_EMOJI.peluk },
  { key: 'tertawa', label: 'Tertawa', emoji: REACTION_EMOJI.tertawa },
]
const SparklesIcon = () => <Emoji src="/emoji/2728.svg" size={16} />
function RichText({ text, onToken }: { text: string; onToken?: (token: string) => void }) {
  const parts = text.split(/([@#][A-Za-z0-9_]{2,30})/g)
  return <>{parts.map((part, i) => /^[@#]/.test(part)
    ? <button key={i} type="button" className="token-chip" onClick={(e) => { e.stopPropagation(); onToken?.(part) }}>{part}</button>
    : <span key={i}>{part}</span>)}</>
}
const Emoji = ({ src, size = 18 }: { src: string; size?: number }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt="" width={size} height={size} loading="lazy" style={{ display: 'inline-block', verticalAlign: '-3px' }} />
)

const composerSchema = z.object({
  text: z.string().trim().min(10, 'Pengakuan minimal 10 karakter, biar kerasa ceritanya.').max(MAX_CONFESSION_LENGTH),
  category: z.enum(CATEGORIES),
  color: z.string(),
  alias: z.string().max(24),
  kampus: z.string().max(160).optional(),
})
type ComposerValues = z.infer<typeof composerSchema>

function tiltFor(id: string) {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 997
  return ((hash % 5) - 2) * 0.7
}

export default function UnsaidBoard() {
  const board = useBoard()
  const { ui } = board
  const boardRef = useRef<HTMLElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const intersection = useIntersection(sentinelRef as React.RefObject<HTMLElement>, { rootMargin: '240px' })
  const isWide = useMedia('(min-width: 720px)', false)
  const [, copyToClipboard] = useCopyToClipboard()
  const [savedAlias, setSavedAlias] = useLocalStorage('unsaid-alias', '')
  const [savedDraft, setSavedDraft] = useLocalStorage('unsaid-draft', '')
  const [deviceId] = useLocalStorage('unsaid-device-id', `device-${Math.random().toString(36).slice(2, 10)}`)
  const [notifState, setNotifState] = useState<'idle' | 'aktif' | 'ditolak' | 'belum-dikonfigurasi' | 'tidak-didukung'>('idle')
  const [formError, setFormError] = useState('')
  const [kampusList, setKampusList] = useState<{ id: string; nama: string; singkatan: string; provinsi: string; kota: string; kelompok: string }[]>([])
  const [kampusQuery, setKampusQuery] = useState('')
  const [view, setView] = useState<'papan' | 'saya' | 'kampus' | 'aturan' | 'tentang'>('papan')
  const [detail, setDetail] = useState<Confession | null>(null)
  const goView = (v: typeof view) => { setView(v); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const [explore, setExplore] = useState<Confession | null>(null)
  const randomCard = () => {
    const pool = board.items.filter((i) => !i.seed)
    const list = pool.length ? pool : board.items
    if (list.length) setExplore(list[Math.floor(Math.random() * list.length)])
  }
  useEffect(() => {
    const handler = (e: Event) => {
      const token = (e as CustomEvent).detail as string
      goView('papan'); ui.setQuery(token); ui.setFilter('Semua')
      boardRef.current?.scrollIntoView({ behavior: 'smooth' })
      ui.showToast(token.startsWith('#') ? `Menampilkan hashtag ${token}` : `Menampilkan yang menyebut ${token}`)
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
  function downloadBlob(blob: Blob) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = `unsaid-${shareFormat}.png`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  async function downloadImage() {
    if (!shareItem) return
    downloadBlob(await renderShareImage(shareItem, shareFormat))
    ui.showToast('Gambar PNG diunduh.')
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
    <div className="app">
      {view === 'papan' && (<header className="hero">
        <nav className="nav">
          <span className="brand"><Pin size={18} /> Unsaid</span>
          <button className="nav-cta" onClick={() => ui.setComposerOpen(true)}><PenLine size={16} /> Tulis Pengakuan</button>
        </nav>
        <motion.div className="hero-inner" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <p className="eyebrow">UNSAID · TULIS YANG TAK TERUCAP</p>
          <h1>Tulis yang selama ini<br />cuma kamu simpan sendiri.</h1>
          <p className="hero-sub">Tempel pengakuan atau curhatanmu sebagai catatan di papan. Orang lain bisa memberi hati, peluk, tawa, dan komentar, semuanya tanpa nama.</p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={() => ui.setComposerOpen(true)}><PenLine size={18} /> Tempel Pengakuan</button>
            <button className="btn-ghost" onClick={() => boardRef.current?.scrollIntoView({ behavior: 'smooth' })}>Lihat Papan <ChevronDown size={18} /></button>
          </div>
          <div className="hero-stats">
            <span><strong>{board.totalVisible}</strong> kartu di papan</span>
            <span><strong>{board.totalReactions.toLocaleString('id-ID')}</strong> reaksi</span>
            <span><ShieldCheck size={15} /> moderasi berlapis</span>
          </div>
          <button className="notif-btn" onClick={turnOnNotifications}>
            <Bell size={15} />
            {notifState === 'aktif' ? 'Notifikasi aktif' : 'Aktifkan notifikasi pengakuan baru'}
          </button>
          {!firebaseConfigured() && <p className="notif-note">Notifikasi Firebase menunggu project terhubung.</p>}
        </motion.div>
        <div className="hero-notes" aria-hidden="true">
          <motion.span style={{ background: '#F3C3CE' }} animate={{ y: [0, -10, 0], rotate: [-4, -2, -4] }} transition={{ repeat: Infinity, duration: 5 }}>aku kangen, tapi gengsi…</motion.span>
          {isWide && <motion.span style={{ background: '#C3D4DE' }} animate={{ y: [0, 10, 0], rotate: [3, 5, 3] }} transition={{ repeat: Infinity, duration: 6 }}>pura-pura paham di kelas</motion.span>}
          <motion.span style={{ background: '#F6DC8F' }} animate={{ y: [0, -8, 0], rotate: [-2, 1, -2] }} transition={{ repeat: Infinity, duration: 5.5 }}>gajian tinggal kenangan</motion.span>
        </div>
      </header>)}

      {view === 'papan' && (<main ref={boardRef} className="board-section">
        <div className="board-head">
          <h2>Papan hari ini</h2>
          <p>Kartu berlabel <em>Contoh</em> adalah contoh isi papan.{board.serverConfigured ? '' : ' Pengakuan yang kamu tempel tersimpan di perangkat ini.'}</p>
        </div>

        <div className="toolbar">
          <label className="search">
            <Search size={17} />
            <input value={ui.query} onChange={(e) => ui.setQuery(e.target.value)} placeholder="Cari pengakuan, nama samaran, kategori…" />
            {ui.query && <button aria-label="Hapus pencarian" onClick={() => ui.setQuery('')}><X size={15} /></button>}
          </label>
          <div className="sort-toggle" role="group" aria-label="Urutkan">
            <button className={ui.sort === 'terbaru' ? 'active' : ''} onClick={() => ui.setSort('terbaru')}><Clock3 size={15} /> Terbaru</button>
            <button className={ui.sort === 'reaksi' ? 'active' : ''} onClick={() => ui.setSort('reaksi')}><TrendingUp size={15} /> Reaksi</button>
            <button className={ui.sort === 'terpanas' ? 'active' : ''} onClick={() => ui.setSort('terpanas')}><Flame size={15} /> Terpanas</button>
          </div>
        </div>

        <div className="chips">
          {(['Semua', ...CATEGORIES] as const).map((c) => (
            <button key={c} className={ui.filter === c ? 'chip active' : 'chip'} onClick={() => ui.setFilter(c)}>{c !== 'Semua' && <Emoji src={CATEGORY_EMOJI[c]} size={16} />} {c}</button>
          ))}
        </div>

        <div className="chips range-chips">
          {([['', 'Semua waktu'], ['hari', 'Hari ini'], ['minggu', 'Minggu ini']] as const).map(([v, label]) => (
            <button key={label} className={ui.range === v ? 'chip active' : 'chip'} onClick={() => ui.setRange(v)}>{label}</button>
          ))}
          <button className="chip explore-chip" onClick={randomCard}><SparklesIcon /> Jelajah Acak</button>
        </div>
        {ui.kampusFilter && (
          <div className="kampus-filter">
            <span>Papan kampus: <strong>{ui.kampusFilter}</strong></span>
            <button onClick={() => ui.setKampusFilter('')}><X size={14} /> Semua kampus</button>
          </div>
        )}

        {board.visible.length === 0 ? (
          <div className="empty">
            <Pin size={28} />
            <p>Belum ada kartu yang cocok. Coba kata lain, atau tempel pengakuan pertamamu.</p>
            <button className="btn-primary" onClick={() => ui.setComposerOpen(true)}><PenLine size={16} /> Tulis Pengakuan</button>
          </div>
        ) : (
          <div className="masonry">
            <AnimatePresence>
              {board.visible.map((item) => (
                <ConfessionCard key={item.id} item={item} reactedKeys={board.reacted[item.id] || []}
                  onReact={board.react} onReport={board.report} onShare={setShareItem} onComment={board.comment} onDetail={setDetail} onKampus={(nama) => ui.setKampusFilter(nama)} />
              ))}
            </AnimatePresence>
          </div>
        )}
        <div ref={sentinelRef} aria-hidden="true" />

        <footer className="footer">
          <p><ShieldCheck size={15} /> Jaga papan tetap aman: jangan tulis nama lengkap, alamat, nomor telepon, atau data pribadi orang lain. Kartu yang dilaporkan 3 kali otomatis disembunyikan. Emoji: Twemoji (CC BY 4.0).</p>
        </footer>

      </main>)}
      {view === 'saya' && <MyPage deviceId={board.myDeviceId} onShare={setShareItem} showToast={ui.showToast} />}
      {view === 'kampus' && <KampusPage items={board.items} onPick={(nama) => { ui.setKampusFilter(nama); goView('papan') }} />}
      {view === 'aturan' && <InfoPage kind="aturan" />}
      {view === 'tentang' && <InfoPage kind="tentang" />}

      <nav className="bottom-nav" aria-label="Navigasi utama">
        <button className={view === 'papan' ? 'active' : ''} onClick={() => goView('papan')}><Home size={21} /><span>Papan</span></button>
        <button className={view === 'kampus' ? 'active' : ''} onClick={() => goView('kampus')}><GraduationCap size={21} /><span>Kampus</span></button>
        <button className="bottom-write" onClick={() => ui.setComposerOpen(true)} aria-label="Tulis pengakuan"><PenLine size={23} /></button>
        <button className={view === 'saya' ? 'active' : ''} onClick={() => goView('saya')}><UserRound size={21} /><span>Saya</span></button>
        <button className={view === 'aturan' || view === 'tentang' ? 'active' : ''} onClick={() => goView('aturan')}><ScrollText size={21} /><span>Aturan</span></button>
      </nav>

      <AnimatePresence>
        {ui.composerOpen && (
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => ui.setComposerOpen(false)}>
            <motion.form className="sheet" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()} onSubmit={form.handleSubmit(onSubmit)}>
              <div className="sheet-head">
                <h3>Tempel pengakuan</h3>
                <button type="button" aria-label="Tutup" onClick={() => ui.setComposerOpen(false)}><X size={20} /></button>
              </div>
              <div className="preview" style={{ background: watched.color }}>
                <span className="preview-pin"><Pin size={16} /></span>
                <p>{watched.text.trim() || 'Pengakuanmu akan tampil seperti ini…'}</p>
                <small>{watched.alias.trim() || 'Anonim'} · {watched.category}</small>
              </div>
              <textarea {...form.register('text')} maxLength={MAX_CONFESSION_LENGTH} rows={4}
                placeholder="Tulis pengakuanmu… sebut @nama_samaran atau #topik bila perlu." />
              <div className="field-row"><span className="char-count">{watched.text.length}/{MAX_CONFESSION_LENGTH}</span></div>
              {suggestions.length > 0 && (
                <div className="suggest-box">
                  {suggestions.map((sg) => (
                    <button type="button" key={sg.label} onClick={() => applySuggestion(sg.value, sg.kind)}>
                      <strong>{sg.label}</strong><small>{sg.detail}</small>
                    </button>
                  ))}
                </div>
              )}
              <div className="emoji-row" aria-label="Sisip emoji">
                {[['/emoji/2764.svg', '❤️'], ['/emoji/1f917.svg', '🤗'], ['/emoji/1f602.svg', '😂'], ['/emoji/2728.svg', '✨'], ['/emoji/1f92b.svg', '🤫']].map(([src, ch]) => (
                  <button type="button" key={src} onClick={() => form.setValue('text', `${watched.text}${ch}`)}><Emoji src={src} size={22} /></button>
                ))}
                <span>ketik @ untuk mention, # untuk hashtag</span>
              </div>
              <label className="field-label">Kategori</label>
              <div className="chips">
                {CATEGORIES.map((c: Category) => (
                  <button type="button" key={c} className={watched.category === c ? 'chip active' : 'chip'}
                    onClick={() => form.setValue('category', c)}><Emoji src={CATEGORY_EMOJI[c]} size={16} /> {c}</button>
                ))}
              </div>
              <label className="field-label">Warna kartu</label>
              <div className="swatches">
                {CARD_COLORS.map((c) => (
                  <button type="button" key={c.value} aria-label={c.name} title={c.name}
                    className={watched.color === c.value ? 'swatch active' : 'swatch'}
                    style={{ background: c.value }} onClick={() => form.setValue('color', c.value)} />
                ))}
              </div>
              <label className="field-label">Nama samaran (opsional)</label>
              <input className="text-input" {...form.register('alias')} maxLength={24} placeholder="Anonim" />
              <label className="field-label">Kampus (opsional)</label>
              <input className="text-input" value={kampusQuery}
                onChange={(e) => { setKampusQuery(e.target.value); form.setValue('kampus', '') }}
                placeholder="Ketik nama kampus, mis. Mardira / UGM…" />
              {watched.kampus && <p className="kampus-chosen">Terpilih: <strong>{watched.kampus}</strong></p>}
              {kampusSuggestions.length > 0 && (
                <div className="kampus-suggestions">
                  {kampusSuggestions.map((k) => (
                    <button type="button" key={k.id} onClick={() => { form.setValue('kampus', k.nama); setKampusQuery(k.nama) }}>
                      <strong>{k.nama}</strong>{k.singkatan ? ` (${k.singkatan})` : ''}
                      <small>{k.kelompok} · {k.kota}{k.kota ? ', ' : ''}{k.provinsi}</small>
                    </button>
                  ))}
                </div>
              )}
              {(formError || form.formState.errors.text?.message) && (
                <p className="form-error">{formError || form.formState.errors.text?.message}</p>
              )}
              <button className="btn-primary full" type="submit" disabled={board.submitting}>
                <Send size={17} /> {board.submitting ? 'Memeriksa moderasi…' : 'Tempel ke Papan'}
              </button>
              <p className="sheet-note">Moderasi AI server-side + filter lokal, batas {MAX_CONFESSION_LENGTH} karakter, jeda 30 detik. Yang meragukan masuk antrean.</p>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {explore && (
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setExplore(null)}>
            <motion.div className="sheet" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              <div className="sheet-head"><h3>Jelajah satu-satu</h3>
                <button type="button" aria-label="Tutup" onClick={() => setExplore(null)}><X size={20} /></button></div>
              <motion.div key={explore.id} className="preview" style={{ background: explore.color }}
                initial={{ opacity: 0, x: 40, rotate: 2 }} animate={{ opacity: 1, x: 0, rotate: -1 }}>
                <span className="preview-pin"><Pin size={16} /></span>
                <p>{explore.text}</p>
                <small>{explore.alias} · {explore.category}{explore.kampus ? ` · ${explore.kampus}` : ''}</small>
              </motion.div>
              <button className="btn-primary full" onClick={randomCard}>Kartu Berikutnya</button>
              <button className="btn-ghost full share-download" onClick={() => { setShareItem(explore); setExplore(null) }}>Bagikan sebagai Gambar</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detail && (
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDetail(null)}>
            <motion.div className="sheet" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              <div className="sheet-head"><h3>Detail pengakuan</h3>
                <button type="button" aria-label="Tutup" onClick={() => setDetail(null)}><X size={20} /></button></div>
              <div className="preview" style={{ background: detail.color }}>
                <span className="preview-pin"><Pin size={16} /></span>
                <p>{detail.text}</p>
                <small>{detail.alias} · {detail.category}{detail.kampus ? ` · ${detail.kampus}` : ''}</small>
              </div>
              <p className="detail-meta">{formatDistanceToNow(detail.at, { addSuffix: true, locale: localeId })} · {detail.comments.length} komentar</p>
              <button className="btn-primary full" onClick={() => { setShareItem(detail); setDetail(null) }}><Share2 size={17} /> Bagikan sebagai Gambar</button>
              <button className="btn-ghost full share-download" onClick={async () => {
                await copyToClipboard(`${window.location.origin}/?post=${detail.id}`)
                ui.showToast('Tautan langsung pengakuan disalin.')
              }}>Salin Tautan Langsung</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {shareItem && (
          <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShareItem(null)}>
            <motion.div className="sheet share-sheet" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 260 }} onClick={(e) => e.stopPropagation()}>
              <div className="sheet-head">
                <h3>Bagikan sebagai gambar</h3>
                <button type="button" aria-label="Tutup" onClick={() => setShareItem(null)}><X size={20} /></button>
              </div>
              <div className="sort-toggle share-format" role="group" aria-label="Format gambar">
                <button className={shareFormat === 'story' ? 'active' : ''} onClick={() => setShareFormat('story')}>Story 9:16</button>
                <button className={shareFormat === 'square' ? 'active' : ''} onClick={() => setShareFormat('square')}>Persegi 1:1</button>
              </div>
              <div className={shareFormat === 'story' ? 'share-preview story' : 'share-preview square'}>
                {sharePreview
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={sharePreview} alt="Pratinjau kartu gambar pengakuan" />
                  : <p>Menyiapkan gambar…</p>}
              </div>
              <button className="btn-primary full" onClick={shareImage} disabled={shareBusy}>
                <Share2 size={17} /> {shareBusy ? 'Menyiapkan…' : 'Bagikan Gambar ke WA / Sosial'}
              </button>
              <button className="btn-ghost full share-download" onClick={downloadImage}>Unduh PNG</button>
              <p className="sheet-note">Gambar 1080px, tajam untuk WA Story, status, dan feed sosial.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {ui.toast && (
          <motion.div className="toast" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
            {ui.toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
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
    if (commentText.trim().length >= 2 && onComment(item.id, commentAlias || '', commentText.trim(), replyTo)) { setCommentText(''); setReplyTo(undefined) }
  }

  return (
    <motion.article className="card" style={{ background: item.color, rotate: tiltFor(item.id) }}
      initial={{ opacity: 0, y: 26, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }} whileHover={{ rotate: 0, y: -4 }} transition={{ duration: 0.35 }}>
      <span className="card-pin"><Pin size={15} /></span>
      <div className="card-meta">
        <span className="card-category"><Emoji src={CATEGORY_EMOJI[item.category]} size={15} /> {item.category}</span>
        {item.seed && <span className="card-seed">Contoh</span>}
        <span className="card-time">{formatDistanceToNow(item.at, { addSuffix: true, locale: localeId })}</span>
      </div>
      <p className="card-text" onClick={() => onDetail(item)} style={{ cursor: 'pointer' }}><RichText text={item.text} onToken={(t) => window.dispatchEvent(new CustomEvent('unsaid-token', { detail: t }))} /></p>
      <p className="card-alias">— {item.alias}</p>
      {item.kampus && <button type="button" className="card-kampus" onClick={() => onKampus(item.kampus as string)}>{item.kampus}</button>}
      <div className="card-actions">
        {REACTIONS.map(({ key, label, emoji }) => (
          <button key={key} aria-label={label} title={label}
            className={reactedKeys.includes(key) ? 'reaction active' : 'reaction'}
            onClick={() => onReact(item.id, key)}>
            <Emoji src={emoji} size={19} /> {item.reactions[key]}
          </button>
        ))}
        <button className="icon-btn" aria-label="Komentar" title="Komentar" onClick={() => setOpen((v) => !v)}>
          <MessageCircle size={16} /> {item.comments.length}
        </button>
        <button className="icon-btn" aria-label="Bagikan" title="Bagikan sebagai gambar" onClick={() => onShare(item)}>
          <Share2 size={16} />
        </button>
        <button className="icon-btn muted" aria-label="Laporkan" title="Laporkan kartu" onClick={() => onReport(item.id)}>
          <Flag size={15} />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="comments" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            {item.comments.length === 0 && <p className="comment-empty">Belum ada komentar. Jadilah yang pertama menyemangati.</p>}
            {item.comments.map((c) => (
              <div key={c.id} className={c.parentId ? 'comment reply' : 'comment'}>
                <strong>{c.alias}</strong>
                <span>{formatDistanceToNow(c.at, { addSuffix: true, locale: localeId })}</span>
                <p>{c.text}</p>
                <button type="button" className="comment-reply" onClick={() => setReplyTo(c.id)}>Balas</button>
              </div>
            ))}
            <input className="text-input small" value={commentAlias || ''} maxLength={24}
              onChange={(e) => setCommentAlias(e.target.value)} placeholder="Nama samaran (opsional)" />
            <div className="comment-form">
              <input className="text-input small" value={commentText} maxLength={240}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') sendComment() }}
                placeholder={replyTo ? "Balas komentar…" : "Komentar anonim…"} />
              <button aria-label="Kirim komentar" onClick={sendComment}><Send size={16} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}

function MyPage({ deviceId, onShare, showToast }: {
  deviceId: string; onShare: (item: Confession) => void; showToast: (t: string) => void
}) {
  const [mine, setMine] = useState<Confession[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string>('')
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
    <main className="page-section">
      <div className="board-head"><h2>Pengakuan Saya</h2>
        <p>Satu HP satu ID akun. Hapus cookie/data tidak mengubah ID; ganti browser di HP yang sama diantisipasi lewat pemetaan sidik jari. Browser membatasi sinyal demi privasi, jadi simpan kode pemulihanmu untuk klaim yang pasti.</p></div>
      <div className="account-card">
        <p><strong>ID perangkat:</strong> <code>{deviceId || 'memuat…'}</code></p>
        {recovery ? <p><strong>Kode pemulihan:</strong> <code>{recovery}</code>{' '}
          <button className="mini-btn" onClick={() => { copy(recovery); showToast('Kode pemulihan disalin. Simpan baik-baik.') }}>Salin</button></p>
          : <p>Kode pemulihan muncul saat akun perangkat pertama dibuat di browser ini.</p>}
        <div className="claim-row">
          <input className="text-input small" value={claimCode} onChange={(e) => setClaimCode(e.target.value)} placeholder="Punya kode pemulihan? Tempel di sini" />
          <button className="mini-btn" onClick={async () => {
            const id = await claimWithCode(claimCode.trim())
            showToast(id ? 'Akun berhasil diklaim di perangkat ini.' : 'Kode pemulihan tidak ditemukan.')
            if (id) setTimeout(() => window.location.reload(), 600)
          }}>Klaim Akun</button>
        </div>
      </div>
      {unread > 0 && <button className="btn-ghost" onClick={async () => {
        await fetch('/api/me/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId }) })
        showToast('Semua komentar ditandai dibaca.'); load()
      }}>Tandai {unread} komentar baru dibaca</button>}
      {loading ? <p className="page-note">Memuat pengakuanmu…</p>
        : mine.length === 0 ? <div className="empty"><Pin size={28} /><p>Belum ada pengakuan dari perangkat ini. Tempel pengakuan pertamamu dari tombol tulis di bawah.</p></div>
        : mine.map((item) => (
          <article key={item.id} className="card my-card" style={{ background: item.color }}>
            <div className="card-meta">
              <span className="card-category"><Emoji src={CATEGORY_EMOJI[item.category]} size={15} /> {item.category}</span>
              <span className={`status-badge ${item.status}`}>{item.status === 'lolos' ? 'Tampil' : item.status === 'tahan' ? 'Antrean moderasi' : 'Ditolak'}</span>
              <span className="card-time">{formatDistanceToNow(item.at, { addSuffix: true, locale: localeId })}</span>
            </div>
            {editing === item.id ? (
              <>
                <textarea className="text-input" rows={4} maxLength={500} value={editText} onChange={(e) => setEditText(e.target.value)} />
                <div className="card-actions" style={{ marginTop: 10 }}>
                  <button className="reaction" onClick={async () => {
                    const res = await fetch(`/api/posts/${item.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId, text: editText }) })
                    const data = await res.json()
                    showToast(data.ok ? 'Pengakuan diperbarui, moderasi ulang selesai.' : 'Gagal memperbarui pengakuan.')
                    setEditing(''); load()
                  }}>Simpan</button>
                  <button className="reaction" onClick={() => setEditing('')}>Batal</button>
                </div>
              </>
            ) : <p className="card-text">{item.text}</p>}
            {item.moderationReason && item.status !== 'lolos' && <p className="page-note">Alasan moderasi: {item.moderationReason}</p>}
            <p className="card-alias">— {item.alias}{item.kampus ? ` · ${item.kampus}` : ''}</p>
            <div className="card-actions">
              {REACTIONS.map(({ key, emoji }) => <span key={key} className="reaction"><Emoji src={emoji} size={19} /> {item.reactions[key]}</span>)}
              <button className="icon-btn" onClick={() => onShare(item)}><Share2 size={16} /> Gambar</button>
              <button className="icon-btn" onClick={() => { setEditing(item.id); setEditText(item.text) }}>Edit</button>
              <button className="icon-btn danger" onClick={async () => {
                const res = await fetch(`/api/posts/${item.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' })
                showToast((await res.json()).ok ? 'Pengakuan dihapus.' : 'Gagal menghapus.')
                load()
              }}><Trash2 size={15} /> Hapus</button>
            </div>
            <div className="comments">
              {item.comments.length === 0 && <p className="comment-empty">Belum ada komentar masuk.</p>}
              {item.comments.map((c) => (
                <div key={c.id} className={c.parentId ? 'comment reply' : 'comment'}>
                  <strong>{c.alias}</strong>
                  <span>{formatDistanceToNow(c.at, { addSuffix: true, locale: localeId })}{!c.readAt && c.ownerId !== deviceId ? ' · baru' : ''}</span>
                  <p>{c.text}</p>
                  <div className="comment-form">
                    <input className="text-input small" value={replyText[c.id] || ''} maxLength={240}
                      onChange={(e) => setReplyText({ ...replyText, [c.id]: e.target.value })} placeholder="Balas komentar ini…" />
                    <button aria-label="Balas" onClick={async () => {
                      const text = (replyText[c.id] || '').trim()
                      if (text.length < 2) return
                      await fetch(`/api/posts/${item.id}/comments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId, alias: item.alias, text, parentId: c.id }) })
                      setReplyText({ ...replyText, [c.id]: '' }); showToast('Balasan terkirim.'); load()
                    }}><Send size={16} /></button>
                    {c.ownerId === deviceId && <button aria-label="Hapus komentar" onClick={async () => {
                      await fetch(`/api/comments/${c.id}?deviceId=${encodeURIComponent(deviceId)}`, { method: 'DELETE' }); load()
                    }}><Trash2 size={15} /></button>}
                  </div>
                </div>
              ))}
            </div>
          </article>
        ))}
    </main>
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
    <main className="page-section">
      <div className="board-head"><h2>Papan Kampus</h2><p>Pilih kampus untuk melihat pengakuan dari kampus itu. Data kampus berbasis PDDikti.</p></div>
      <label className="search"><Search size={17} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kampus, kota, provinsi…" /></label>
      <div className="kampus-grid">
        {shown.map((k) => (
          <button key={k.id} className="kampus-card" onClick={() => onPick(k.nama)}>
            <Emoji src={CATEGORY_EMOJI['Sekolah/Kampus']} size={26} />
            <strong>{k.nama}</strong>
            <small>{k.kelompok} · {k.kota}{k.kota ? ', ' : ''}{k.provinsi}</small>
            <span>{counts.get(k.nama) || 0} pengakuan di papan</span>
          </button>
        ))}
      </div>
    </main>
  )
}

function InfoPage({ kind }: { kind: 'aturan' | 'tentang' }) {
  return (
    <main className="page-section">
      <div className="board-head"><h2>{kind === 'aturan' ? 'Aturan Papan' : 'Tentang Unsaid'}</h2></div>
      <div className="info-card">
        {kind === 'aturan' ? <>
          <p><strong>Jaga orang lain.</strong> Jangan tulis nama lengkap, alamat, nomor telepon, atau data pribadi siapa pun. Fitnah, doxing, pelecehan, ancaman, dan spam ditahan atau ditolak moderasi.</p>
          <p><strong>Moderasi berlapis.</strong> Pengakuan dinilai AI dan filter lokal sebelum tampil. Yang meragukan masuk antrean. Kartu yang dilaporkan 3 perangkat berbeda otomatis disembunyikan.</p>
          <p><strong>Satu HP satu ID.</strong> Akunmu terikat perangkat lewat sidik jari browser. Hapus cookie tidak mengubah ID, ganti browser di HP yang sama diantisipasi pemetaan sidik jari. Simpan kode pemulihan di halaman Saya untuk klaim yang pasti, karena browser membatasi sinyal demi privasi.</p>
          <p><strong>Butuh bantuan?</strong> Bila kamu sedang tertekan, cerita ke orang terdekat atau tenaga profesional. Papan ini tempat curhat, bukan pengganti bantuan darurat.</p>
        </> : <>
          <p><strong>Unsaid — tulis yang tak terucap.</strong> Papan pengakuan anonim berbentuk sticky notes: tempel, beri reaksi, komentar, lalu bagikan sebagai gambar ke WA dan sosial.</p>
          <p>Dibangun dengan Next.js, Neon, moderasi AI Bynara, notifikasi Firebase, dan emoji Twemoji (CC BY 4.0). Data kampus berbasis PDDikti.</p>
          <p>Pengakuanmu bisa dikelola di halaman Saya: edit, hapus, balas komentar, dan lihat status moderasinya.</p>
        </>}
      </div>
    </main>
  )
}
