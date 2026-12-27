'use client'

/**
 * Bottom sheet interaktif setara @gorhom/bottom-sheet untuk web.
 * Gorhom khusus React Native; padanan web-nya Vaul: seret untuk tutup,
 * latar redup mengikuti seretan, animasi pegas, handle.
 *
 * Tinggi sheet MENGIKUTI KONTEN (fit-content): snap point diukur dari
 * tinggi asli konten, bukan fraksi layar tetap, jadi sheet pendek tidak
 * menyisakan ruang kosong besar di bawah. Konten yang lebih tinggi dari
 * batas maksimum berhenti di batas itu dan bergulir di dalam.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import styled from '@emotion/styled'
import { Drawer } from 'vaul'
const token = { surfaceRaised: '#1C1C1C', ink: '#F3F5F7', line: '#262626' }
const shadowPop = '0 18px 44px -14px rgba(0,0,0,.75)'

const Overlay = styled(Drawer.Overlay)`
  position: fixed; inset: 0; z-index: 56; background: rgba(0, 0, 0, .55);
  -webkit-tap-highlight-color: transparent;
`
const Content = styled(Drawer.Content)`
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 57;
  margin: 0 auto; width: 100%; max-width: 560px;
  display: flex; flex-direction: column; outline: none;
  background: ${token.surfaceRaised}; color: ${token.ink};
  border-top: 1px solid ${token.line}; border-radius: 24px 24px 0 0;
  box-shadow: ${shadowPop};
  -webkit-tap-highlight-color: transparent;
  @media (prefers-reduced-motion: reduce) { transition: none !important; }
`
const HandleWrap = styled.div`
  flex: none; display: flex; justify-content: center;
  padding: 10px 0 4px; cursor: grab; touch-action: none;
  &:active { cursor: grabbing; }
`
const Handle = styled(Drawer.Handle)`
  width: 36px !important; height: 4px !important; border-radius: 999px;
  background: #4A4A4A !important; opacity: 1 !important; flex: none;
`
const Scroll = styled.div`
  flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
  /* Padding bawah ringkas + safe-area, tidak menambah ruang kosong. */
  padding-bottom: calc(8px + env(safe-area-inset-bottom));
`
const SrTitle = styled(Drawer.Title)`
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap;
`

export function BottomSheet({ open, onOpenChange, dismissible = true, label, snapPoints = [0.55, 0.92], children }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  dismissible?: boolean
  label: string
  /** Nilai terakhir = batas tinggi maksimum (fraksi layar). Tinggi tampil mengikuti konten. */
  snapPoints?: number[]
  children: ReactNode
}) {
  const maxFraction = snapPoints[snapPoints.length - 1] ?? 0.92
  const innerRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<ResizeObserver | null>(null)
  const handleRef = useRef<HTMLDivElement | null>(null)
  const dragging = useRef(false)
  const dragY = useRef<{ start: number; last: number } | null>(null)
  // Tinggi pas konten dalam px; null sebelum terukur (pakai batas maksimum sesaat).
  const [fitPx, setFitPx] = useState<number | null>(null)
  const [snap, setSnap] = useState<number | string | null>(null)

  const measure = () => {
    const inner = innerRef.current
    if (!inner || typeof window === 'undefined') return
    const handleH = handleRef.current?.offsetHeight ?? 18
    const bottomPad = 8 // sama dengan padding-bottom Scroll (di luar safe-area)
    const natural = handleH + inner.offsetHeight + bottomPad
    const maxPx = Math.round(window.innerHeight * maxFraction)
    setFitPx(Math.max(120, Math.min(natural, maxPx)))
  }

  // Callback ref: portal Vaul mount belakangan, jadi ukur + amati tepat saat
  // node konten benar-benar terpasang. Konten berubah ukuran (gambar termuat,
  // teks bertambah) -> snap mengikuti.
  const setInner = (node: HTMLDivElement | null) => {
    innerRef.current = node
    observerRef.current?.disconnect()
    observerRef.current = null
    if (node && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => { if (!dragging.current) measure() })
      ro.observe(node)
      observerRef.current = ro
      requestAnimationFrame(measure)
    }
  }
  useEffect(() => {
    if (!open) return
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [open, maxFraction]) // eslint-disable-line react-hooks/exhaustive-deps

  const fitSnap = fitPx !== null ? `${fitPx}px` : maxFraction
  useEffect(() => { if (open && !dragging.current) setSnap(fitSnap) }, [open, fitSnap])

  return (
    <Drawer.Root
      open={open}
      onOpenChange={onOpenChange}
      dismissible={dismissible}
      snapPoints={[fitSnap]}
      fadeFromIndex={0}
      activeSnapPoint={snap}
      setActiveSnapPoint={setSnap}
      closeThreshold={0.25}
      onDrag={(event) => {
        dragging.current = true
        if (!dragY.current) dragY.current = { start: event.clientY, last: event.clientY }
        else dragY.current.last = event.clientY
      }}
      onRelease={() => {
        // Seret turun melewati jarak tutup dari tinggi konten = tutup, seperti gorhom.
        const draggedDown = dragY.current ? dragY.current.last - dragY.current.start : 0
        dragY.current = null
        dragging.current = false
        if (dismissible && draggedDown > 110) onOpenChange(false)
        else setSnap(fitSnap)
      }}
    >
      <Drawer.Portal>
        <Overlay />
        <Content aria-label={label} style={{ height: '100dvh' }}>
          <SrTitle>{label}</SrTitle>
          <Drawer.Description style={{ display: 'none' }}>{label}</Drawer.Description>
          <HandleWrap ref={handleRef} aria-hidden="true"><Handle /></HandleWrap>
          <Scroll><div ref={setInner}>{children}</div></Scroll>
        </Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
