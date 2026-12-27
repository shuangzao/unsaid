'use client'

import styled from '@emotion/styled'
import {
  Button as AriaButton,
  Input as AriaInput,
  TextField as AriaTextField,
  SearchField as AriaSearchField,
  Label as AriaLabel,
  TextArea as AriaTextArea,
  ToggleButton as AriaToggleButton,
} from 'react-aria-components'

/** Token Unsaid profesional: netral terang, permukaan putih, aksen gradien IG terbatas. */
export const token = {
  paper: '#101010',
  surface: '#101010',
  surfaceRaised: '#1C1C1C',
  ink: '#F3F5F7',
  inkSoft: '#C9CDD2',
  inkFaint: '#8A8D91',
  line: '#262626',
  lineStrong: '#3A3A3A',
  neutralSoft: '#1E1E1E',
  accent: '#F3F5F7',
  accentDark: '#FFFFFF',
  accentSoft: '#262626',
  danger: '#FF6B61',
  dangerSoft: '#2B1614',
}
export const shadowCard = 'none'
export const shadowPop = '0 18px 44px -14px rgba(0,0,0,.75)'
export const instagramGradient = 'linear-gradient(45deg, #FEDA75 0%, #FA7E1E 28%, #D62976 55%, #962FBF 80%, #4F5BD5 100%)'

export const PrimaryButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border: 1px solid ${token.lineStrong}; border-radius: 999px; padding: 12px 22px; box-shadow: none;
  background: ${token.neutralSoft}; color: ${token.ink}; font: inherit; font-weight: 700; font-size: 15px;
  cursor: pointer; min-height: 46px; white-space: nowrap;
  &[data-hovered] { background: ${token.line}; }
  &[data-pressed] { transform: scale(.98); }
  &[data-disabled] { opacity: .55; cursor: default; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 2px; }
`
export const GhostButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  border: 1px solid ${token.line}; border-radius: 999px; padding: 11px 18px;
  background: ${token.surfaceRaised}; color: ${token.ink}; font: inherit; font-weight: 600; font-size: 14.5px;
  cursor: pointer; min-height: 44px; white-space: nowrap;
  &[data-hovered] { background: ${token.surface}; border-color: ${token.inkFaint}; }
  &[data-disabled] { opacity: .55; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 2px; }
`
export const QuietButton = styled(AriaButton)`
  display: inline-flex; align-items: center; gap: 6px;
  border: 0; background: none; padding: 6px 4px; color: ${token.accent};
  font: inherit; font-weight: 700; font-size: 13.5px; cursor: pointer;
  &[data-hovered] { text-decoration: underline; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 2px; border-radius: 2px; }
`
export const IconButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  border: 0; background: transparent; border-radius: 0; padding: 6px 4px; min-width: 36px; min-height: 36px;
  -webkit-tap-highlight-color: transparent;
  color: ${token.inkFaint}; font: inherit; font-weight: 600; font-size: 13px; cursor: pointer;
  transition: transform .15s ease, background .15s ease;
  svg { color: ${token.ink}; transition: transform .18s cubic-bezier(.34,1.56,.64,1); }
  &[data-hovered] { background: transparent; color: ${token.ink}; }
  &[data-pressed] { transform: scale(.92); }
  &[data-pressed] svg { transform: scale(1.18); }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 1px; }
`
export const Chip = styled(AriaToggleButton)`
  display: inline-flex; align-items: center; gap: 6px; min-height: 38px;
  border: 1px solid ${token.line}; border-radius: 999px; padding: 7px 14px;
  background: ${token.surface}; color: ${token.inkSoft}; font: inherit; font-weight: 600; font-size: 13.5px; cursor: pointer; white-space: nowrap; flex: none;
  transition: transform .15s ease, background .15s ease, border-color .15s ease;
  &[data-hovered] { border-color: ${token.lineStrong}; color: ${token.ink}; }
  &[data-pressed] { transform: scale(.96); }
  &[data-selected] { background: ${token.neutralSoft}; border-color: ${token.lineStrong}; color: ${token.ink}; }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 2px; }
`
export const Field = styled(AriaTextField)`
  display: flex; flex-direction: column; gap: 7px;
`
export const FieldLabel = styled(AriaLabel)`
  font-size: 12.5px; font-weight: 700; letter-spacing: .02em; color: ${token.inkSoft};
`
const inputCss = `
  width: 100%; border: 1px solid transparent; border-radius: 14px;
  padding: 12px 14px; font: inherit; font-size: 15px; background: ${token.neutralSoft}; color: ${token.ink};
  outline: none; -webkit-tap-highlight-color: transparent;
  transition: border-color .18s ease, box-shadow .18s ease, background .18s ease;
  &[data-focused] { border-color: ${token.lineStrong}; background: ${token.surfaceRaised}; box-shadow: 0 0 0 3px rgba(255,255,255,.08); }
  &::placeholder { color: ${token.inkFaint}; }
`
export const TextInput = styled(AriaInput)`${inputCss}`
export const TextAreaInput = styled(AriaTextArea)`
  ${inputCss}
  line-height: 1.6; resize: vertical; min-height: 118px;
`
export const SearchBox = styled(AriaSearchField)`
  flex: 1; display: flex; align-items: center; gap: 9px;
  border: 1px solid transparent; border-radius: 999px; padding: 0 16px;
  background: ${token.neutralSoft}; color: ${token.inkFaint}; min-height: 46px;
  transition: border-color .18s ease, box-shadow .18s ease, background .18s ease;
  &[data-focused] { border-color: ${token.lineStrong}; background: ${token.surfaceRaised}; box-shadow: 0 0 0 3px rgba(255,255,255,.08); }
  /* Input di dalam pill: tanpa kotak/border sendiri, satu pill bersih. */
  && input {
    flex: 1; border: 0 !important; outline: 0 !important; background: transparent !important;
    box-shadow: none !important; border-radius: 0; font: inherit;
    font-size: 15px; color: ${token.ink}; min-width: 0; padding: 12px 0;
    -webkit-tap-highlight-color: transparent;
    &::placeholder { color: ${token.inkFaint}; }
    &::-webkit-search-cancel-button { display: none; }
  }
  > svg { flex: none; }
`

import {
  Select as AriaSelect, SelectValue, Popover as AriaPopover,
  ListBox as AriaListBox, ListBoxItem as AriaListBoxItem,
  ModalOverlay as AriaModalOverlay, Modal as AriaModal, Dialog as AriaDialog,
  Heading as AriaHeading,
} from 'react-aria-components'
import { Check, ChevronDown } from 'lucide-react'
import { useState, type ComponentType } from 'react'

const SelectRoot = styled(AriaSelect)`display: flex; flex-direction: column; gap: 6px; min-width: 0;`
const SelectButton = styled(AriaButton)`
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  border: 1px solid ${token.line}; border-radius: 12px; padding: 10px 11px; height: 46px; min-height: 46px;
  background: ${token.surface}; color: ${token.ink}; font: inherit; font-weight: 600; font-size: 13.5px; letter-spacing: -.01em;
  cursor: pointer; width: 100%; transition: border-color .15s ease, box-shadow .15s ease;
  &[data-hovered] { border-color: ${token.inkFaint}; }
  &[aria-expanded='true'] { border-color: ${token.accent}; box-shadow: 0 0 0 4px rgba(255,255,255,.12); }
  &[aria-expanded='true'] svg { transform: rotate(180deg); }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 2px; }
  svg { color: ${token.inkFaint}; flex: none; transition: transform .18s ease; }
  .select-text { flex: 1; min-width: 0; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25; }
  .select-value-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`
const SelectPopover = styled(AriaPopover)`
  background: ${token.surfaceRaised}; border: 1px solid ${token.lineStrong}; border-radius: 16px;
  box-shadow: ${shadowPop}; padding: 6px; width: var(--trigger-width); min-width: var(--trigger-width);
  max-width: calc(100vw - 36px); max-height: 320px; overflow-y: auto; outline: none; z-index: 55;
  transform-origin: top center;
  &[data-entering] { animation: unsaid-pop-in .16s ease-out; }
  &[data-exiting] { animation: unsaid-pop-out .12s ease-in; }
  @keyframes unsaid-pop-in { from { opacity: 0; transform: translateY(-4px) scale(.985); } to { opacity: 1; transform: none; } }
  @keyframes unsaid-pop-out { from { opacity: 1; } to { opacity: 0; transform: translateY(-3px) scale(.99); } }
  @media (prefers-reduced-motion: reduce) { &[data-entering], &[data-exiting] { animation: none; } }
`
const SelectList = styled(AriaListBox)`outline: none; display: flex; flex-direction: column;`
const SelectItem = styled(AriaListBoxItem)`
  padding: 10px 12px; border-radius: 10px; font-size: 14px; font-weight: 550; color: ${token.ink};
  cursor: pointer; outline: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  &[data-focused] { background: ${token.accentSoft}; }
  &[data-selected] { color: ${token.accentDark}; font-weight: 750; }
  &[data-selected]::after { content: '✓'; color: ${token.accent}; font-weight: 800; }
`

/* ---------- Filter ala Instagram: pill geser + sheet pilihan bawah ---------- */
export const FilterPill = styled(AriaButton)`
  display: inline-flex; align-items: center; gap: 6px; min-height: 38px; flex: none;
  border: 1px solid ${token.line}; border-radius: 999px; padding: 7px 14px;
  background: ${token.surface}; color: ${token.ink}; font: inherit; font-weight: 650; font-size: 13.5px;
  cursor: pointer; white-space: nowrap;
  svg { color: ${token.inkFaint}; flex: none; }
  &[data-hovered] { border-color: ${token.lineStrong}; }
  transition: transform .15s ease, background .15s ease;
  &[data-pressed] { background: ${token.neutralSoft}; transform: scale(.96); }
  &[data-focus-visible] { outline: 3px solid rgba(255,255,255,.4); outline-offset: 2px; }
  &.active { background: ${token.neutralSoft}; border-color: ${token.lineStrong}; color: ${token.ink}; }
  &.active svg { color: ${token.inkSoft}; }
`
/* Sheet gaya Threads: naik dari bawah, sudut atas membulat, handle kecil,
   latar gelap terangkat, baris pilihan bersih berikon dengan centang. */
const SheetOverlay = styled(AriaModalOverlay)`
  position: fixed; inset: 0; z-index: 56; background: rgba(0,0,0,.55);
  display: flex; align-items: flex-end; justify-content: center;
  &[data-entering] { animation: unsaid-fade-in .18s ease-out; }
  &[data-exiting] { animation: unsaid-fade-out .14s ease-in; }
  @keyframes unsaid-fade-in { from { opacity: 0; } to { opacity: 1; } }
  @keyframes unsaid-fade-out { from { opacity: 1; } to { opacity: 0; } }
  @media (min-width: 720px) { align-items: center; padding: 20px; }
  @media (prefers-reduced-motion: reduce) { &[data-entering], &[data-exiting] { animation: none; } }
`
const SheetModal = styled(AriaModal)`
  width: 100%; max-width: 520px; max-height: 86dvh; overflow-y: auto; outline: none;
  background: ${token.surfaceRaised}; border-top: 1px solid ${token.line}; border-radius: 24px 24px 0 0; box-shadow: ${shadowPop};
  &[data-entering] { animation: unsaid-sheet-up .3s cubic-bezier(.32,.72,.24,1); }
  &[data-exiting] { animation: unsaid-sheet-down .18s ease-in; }
  @keyframes unsaid-sheet-up { from { transform: translateY(64px); opacity: .5; } to { transform: none; opacity: 1; } }
  @keyframes unsaid-sheet-down { from { transform: none; opacity: 1; } to { transform: translateY(48px); opacity: 0; } }
  @media (min-width: 720px) { border-radius: 24px; }
  @media (prefers-reduced-motion: reduce) { &[data-entering], &[data-exiting] { animation: none; } }
`
const SheetBody = styled(AriaDialog)`outline: none; padding: 0 0 calc(10px + env(safe-area-inset-bottom));`
const SheetHandle = styled.span`display: block; width: 36px; height: 4px; border-radius: 999px;
  background: #4A4A4A; margin: 10px auto 4px;`
const SheetTitle = styled(AriaHeading)`margin: 0; padding: 10px 20px 12px; text-align: center;
  font-size: 16px; font-weight: 700; letter-spacing: -.015em; color: ${token.ink};
  border-bottom: 1px solid ${token.line};`
const OptionList = styled(AriaListBox)`outline: none; display: flex; flex-direction: column;`
const OptionItem = styled(AriaListBoxItem)`
  display: flex; align-items: center; gap: 14px; padding: 15px 20px; min-height: 54px;
  font-size: 15px; font-weight: 550; color: ${token.ink}; cursor: pointer; outline: none;
  -webkit-tap-highlight-color: transparent;
  & + & { border-top: 1px solid ${token.line}; }
  .option-icon { flex: none; display: inline-flex; color: ${token.ink}; }
  .option-check { margin-left: auto; flex: none; display: inline-flex; color: ${token.ink}; }
  .option-check svg { opacity: 0; }
  &[data-focused], &[data-hovered] { background: rgba(255,255,255,.04); }
  &[data-pressed] { background: rgba(255,255,255,.07); }
  &[data-selected] { font-weight: 700; }
  &[data-selected] .option-check svg { opacity: 1; }
`

/** Pill filter yang membuka sheet pilihan bawah gaya Threads. */
export function FilterSheetPill({ label, value, options, onChange, defaultValue }: {
  label: string
  value: string
  options: { id: string; label: string; Icon?: ComponentType<{ size?: number; strokeWidth?: number }> }[]
  onChange: (value: string) => void
  defaultValue?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.id === value) || options[0]
  const isActive = defaultValue !== undefined && value !== defaultValue
  return (
    <>
      <FilterPill className={isActive ? 'active' : ''} aria-haspopup="dialog"
        aria-label={`${label}: ${selected?.label || ''}. Ketuk untuk mengubah`}
        onPress={() => setOpen(true)}>
        {selected?.label}
        <ChevronDown size={15} aria-hidden="true" />
      </FilterPill>
      <SheetOverlay isOpen={open} onOpenChange={setOpen} isDismissable>
        <SheetModal>
          <SheetBody aria-label={label}>
            <SheetHandle aria-hidden="true" />
            <SheetTitle slot="title">{label}</SheetTitle>
            <OptionList aria-label={label} selectionMode="single" disallowEmptySelection
              selectedKeys={[value]}
              onSelectionChange={(keys) => {
                const key = [...keys][0]
                if (key) { onChange(String(key)); setOpen(false) }
              }}>
              {options.map((o) => (
                <OptionItem key={o.id} id={o.id} textValue={o.label}>
                  {o.Icon && <span className="option-icon" aria-hidden="true"><o.Icon size={21} strokeWidth={1.8} /></span>}
                  {o.label}
                  <span className="option-check" aria-hidden="true"><Check size={20} strokeWidth={2.2} /></span>
                </OptionItem>
              ))}
            </OptionList>
          </SheetBody>
        </SheetModal>
      </SheetOverlay>
    </>
  )
}

export function FilterSelect({ label, value, options, onChange }: {
  label: string
  value: string
  options: { id: string; label: string }[]
  onChange: (value: string) => void
}) {
  const selectedLabel = options.find((o) => o.id === value)?.label || options[0]?.label || ''
  return (
    <SelectRoot aria-label={label} selectedKey={value} onSelectionChange={(key) => onChange(String(key))}>
      <FieldLabel>{label}</FieldLabel>
      <SelectButton>
        <span className="select-text" aria-hidden="true">{selectedLabel}</span>
        <SelectValue className="select-value-sr" />
        <ChevronDown size={16} aria-hidden="true" />
      </SelectButton>
      <SelectPopover placement="bottom start" offset={6} containerPadding={18}>
        <SelectList>
          {options.map((o) => <SelectItem key={o.id} id={o.id} textValue={o.label}>{o.label}</SelectItem>)}
        </SelectList>
      </SelectPopover>
    </SelectRoot>
  )
}
