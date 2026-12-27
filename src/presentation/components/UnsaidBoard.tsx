'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Bell, ChevronDown, Clock3, Flag, Heart, Laugh, MessageCircle, PenLine, Pin,
  Search, Send, Share2, ShieldCheck, Sparkles, TrendingUp, X,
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
import { useBoard } from '../hooks/use-board'

const REACTIONS: { key: ReactionKey; label: string; icon: typeof Heart }[] = [
  { key: 'hati', label: 'Hati', icon: Heart },
  { key: 'peluk', label: 'Peluk', icon: Sparkles },
  { key: 'tertawa', label: 'Tertawa', icon: Laugh },
]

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

  useEffect(() => { setSavedDraft(watched.text) }, [watched.text, setSavedDraft])
  useEffect(() => {
    if (intersection?.isIntersecting && board.hasMore) ui.showMore()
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

  async function share(item: Confession) {
    const payload = `“${item.text}” — ${item.alias} · Unsaid`
    if (navigator.share) {
      try { await navigator.share({ title: 'Unsaid', text: payload }); return } catch { /* batal */ }
    }
    await copyToClipboard(payload)
    ui.showToast('Teks pengakuan disalin.')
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
      <header className="hero">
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
          <motion.span style={{ background: '#FFC9D6' }} animate={{ y: [0, -10, 0], rotate: [-4, -2, -4] }} transition={{ repeat: Infinity, duration: 5 }}>aku kangen, tapi gengsi…</motion.span>
          {isWide && <motion.span style={{ background: '#B9DCFF' }} animate={{ y: [0, 10, 0], rotate: [3, 5, 3] }} transition={{ repeat: Infinity, duration: 6 }}>pura-pura paham di kelas</motion.span>}
          <motion.span style={{ background: '#FFE89A' }} animate={{ y: [0, -8, 0], rotate: [-2, 1, -2] }} transition={{ repeat: Infinity, duration: 5.5 }}>gajian tinggal kenangan</motion.span>
        </div>
      </header>

      <main ref={boardRef} className="board-section">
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
            <button className={ui.sort === 'reaksi' ? 'active' : ''} onClick={() => ui.setSort('reaksi')}><TrendingUp size={15} /> Terbanyak Reaksi</button>
          </div>
        </div>

        <div className="chips">
          {(['Semua', ...CATEGORIES] as const).map((c) => (
            <button key={c} className={ui.filter === c ? 'chip active' : 'chip'} onClick={() => ui.setFilter(c)}>{c}</button>
          ))}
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
                  onReact={board.react} onReport={board.report} onShare={share} onComment={board.comment} onKampus={(nama) => ui.setKampusFilter(nama)} />
              ))}
            </AnimatePresence>
          </div>
        )}
        <div ref={sentinelRef} aria-hidden="true" />

        <footer className="footer">
          <p><ShieldCheck size={15} /> Jaga papan tetap aman: jangan tulis nama lengkap, alamat, nomor telepon, atau data pribadi orang lain. Kartu yang dilaporkan 3 kali otomatis disembunyikan.</p>
        </footer>
      </main>

      <button className="fab" onClick={() => ui.setComposerOpen(true)} aria-label="Tulis pengakuan"><PenLine size={22} /></button>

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
                placeholder="Tulis pengakuan atau curhatanmu. Tanpa nama, tanpa dihakimi." />
              <div className="field-row"><span className="char-count">{watched.text.length}/{MAX_CONFESSION_LENGTH}</span></div>
              <label className="field-label">Kategori</label>
              <div className="chips">
                {CATEGORIES.map((c: Category) => (
                  <button type="button" key={c} className={watched.category === c ? 'chip active' : 'chip'}
                    onClick={() => form.setValue('category', c)}>{c}</button>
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
        {ui.toast && (
          <motion.div className="toast" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
            {ui.toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ConfessionCard({ item, reactedKeys, onReact, onReport, onShare, onComment, onKampus }: {
  item: Confession
  reactedKeys: ReactionKey[]
  onReact: (id: string, key: ReactionKey) => void
  onReport: (id: string) => void
  onShare: (item: Confession) => void
  onComment: (id: string, alias: string, text: string) => boolean
  onKampus: (nama: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentAlias, setCommentAlias] = useLocalStorage('unsaid-alias', '')

  const sendComment = () => {
    if (commentText.trim().length >= 2 && onComment(item.id, commentAlias || '', commentText.trim())) setCommentText('')
  }

  return (
    <motion.article className="card" style={{ background: item.color, rotate: tiltFor(item.id) }}
      initial={{ opacity: 0, y: 26, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }} whileHover={{ rotate: 0, y: -4 }} transition={{ duration: 0.35 }}>
      <span className="card-pin"><Pin size={15} /></span>
      <div className="card-meta">
        <span className="card-category">{item.category}</span>
        {item.seed && <span className="card-seed">Contoh</span>}
        <span className="card-time">{formatDistanceToNow(item.at, { addSuffix: true, locale: localeId })}</span>
      </div>
      <p className="card-text">{item.text}</p>
      <p className="card-alias">— {item.alias}</p>
      {item.kampus && <button type="button" className="card-kampus" onClick={() => onKampus(item.kampus as string)}>{item.kampus}</button>}
      <div className="card-actions">
        {REACTIONS.map(({ key, label, icon: Icon }) => (
          <button key={key} aria-label={label} title={label}
            className={reactedKeys.includes(key) ? 'reaction active' : 'reaction'}
            onClick={() => onReact(item.id, key)}>
            <Icon size={16} /> {item.reactions[key]}
          </button>
        ))}
        <button className="icon-btn" aria-label="Komentar" title="Komentar" onClick={() => setOpen((v) => !v)}>
          <MessageCircle size={16} /> {item.comments.length}
        </button>
        <button className="icon-btn" aria-label="Bagikan" title="Bagikan / salin teks" onClick={() => onShare(item)}>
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
              <div key={c.id} className="comment">
                <strong>{c.alias}</strong>
                <span>{formatDistanceToNow(c.at, { addSuffix: true, locale: localeId })}</span>
                <p>{c.text}</p>
              </div>
            ))}
            <input className="text-input small" value={commentAlias || ''} maxLength={24}
              onChange={(e) => setCommentAlias(e.target.value)} placeholder="Nama samaran (opsional)" />
            <div className="comment-form">
              <input className="text-input small" value={commentText} maxLength={240}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') sendComment() }}
                placeholder="Komentar anonim…" />
              <button aria-label="Kirim komentar" onClick={sendComment}><Send size={16} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}
