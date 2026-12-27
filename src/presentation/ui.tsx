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
  paper: '#F4F5F7',
  surface: '#FFFFFF',
  ink: '#16181D',
  inkSoft: '#474E5A',
  inkFaint: '#68707E',
  line: '#E2E5EA',
  lineStrong: '#C7CDD6',
  neutralSoft: '#EEF0F3',
  accent: '#C2255C',
  accentDark: '#A61E4D',
  accentSoft: '#FBEFF3',
  danger: '#B42318',
  dangerSoft: '#FDF0EF',
}
export const shadowCard = '0 1px 2px rgba(16,24,40,.04), 0 10px 28px -14px rgba(16,24,40,.16)'
export const shadowPop = '0 2px 6px rgba(16,24,40,.06), 0 22px 48px -18px rgba(16,24,40,.28)'
export const instagramGradient = 'linear-gradient(45deg, #FEDA75 0%, #FA7E1E 28%, #D62976 55%, #962FBF 80%, #4F5BD5 100%)'

export const PrimaryButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border: 0; border-radius: 999px; padding: 12px 22px; box-shadow: 0 6px 16px -8px rgba(22,24,29,.45);
  background: ${token.ink}; color: #FFFFFF; font: inherit; font-weight: 700; font-size: 15px;
  cursor: pointer; min-height: 46px; white-space: nowrap;
  &[data-hovered] { background: #23262E; }
  &[data-pressed] { transform: translateY(1px); }
  &[data-disabled] { opacity: .55; cursor: default; }
  &[data-focus-visible] { outline: 3px solid rgba(194,37,92,.4); outline-offset: 2px; }
`
export const GhostButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  border: 1px solid ${token.line}; border-radius: 999px; padding: 11px 18px;
  background: ${token.surface}; box-shadow: 0 1px 2px rgba(16,24,40,.04); color: ${token.ink}; font: inherit; font-weight: 600; font-size: 14.5px;
  cursor: pointer; min-height: 44px; white-space: nowrap;
  &[data-hovered] { background: ${token.surface}; border-color: ${token.inkFaint}; }
  &[data-disabled] { opacity: .55; }
  &[data-focus-visible] { outline: 3px solid rgba(194,37,92,.4); outline-offset: 2px; }
`
export const QuietButton = styled(AriaButton)`
  display: inline-flex; align-items: center; gap: 6px;
  border: 0; background: none; padding: 6px 4px; color: ${token.accent};
  font: inherit; font-weight: 700; font-size: 13.5px; cursor: pointer;
  &[data-hovered] { text-decoration: underline; }
  &[data-focus-visible] { outline: 3px solid rgba(194,37,92,.4); outline-offset: 2px; border-radius: 2px; }
`
export const IconButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  border: 0; background: none; border-radius: 999px; padding: 8px; min-width: 38px; min-height: 38px;
  color: ${token.inkSoft}; font: inherit; font-weight: 600; font-size: 13px; cursor: pointer;
  &[data-hovered] { background: ${token.neutralSoft}; color: ${token.ink}; }
  &[data-focus-visible] { outline: 3px solid rgba(194,37,92,.4); outline-offset: 1px; }
`
export const Chip = styled(AriaToggleButton)`
  display: inline-flex; align-items: center; gap: 6px; min-height: 38px;
  border: 1px solid ${token.line}; border-radius: 999px; padding: 7px 14px;
  background: ${token.surface}; color: ${token.inkSoft}; font: inherit; font-weight: 600; font-size: 13.5px; cursor: pointer; white-space: nowrap; flex: none;
  &[data-hovered] { border-color: ${token.lineStrong}; color: ${token.ink}; }
  &[data-selected] { background: ${token.ink}; border-color: ${token.ink}; color: #FFFFFF; }
  &[data-focus-visible] { outline: 3px solid rgba(194,37,92,.4); outline-offset: 2px; }
`
export const Field = styled(AriaTextField)`
  display: flex; flex-direction: column; gap: 7px;
`
export const FieldLabel = styled(AriaLabel)`
  font-size: 12.5px; font-weight: 700; letter-spacing: .02em; color: ${token.inkSoft};
`
const inputCss = `
  width: 100%; border: 1px solid ${token.line}; border-radius: 14px;
  padding: 12px 14px; font: inherit; font-size: 15px; background: ${token.surface}; color: ${token.ink};
  outline: none;
  &[data-focused] { border-color: ${token.accent}; box-shadow: 0 0 0 4px rgba(194,37,92,.12); }
  &::placeholder { color: ${token.inkFaint}; }
`
export const TextInput = styled(AriaInput)`${inputCss}`
export const TextAreaInput = styled(AriaTextArea)`
  ${inputCss}
  line-height: 1.6; resize: vertical; min-height: 118px;
`
export const SearchBox = styled(AriaSearchField)`
  flex: 1; display: flex; align-items: center; gap: 9px;
  border: 1px solid ${token.line}; border-radius: 999px; padding: 0 16px; box-shadow: 0 1px 2px rgba(16,24,40,.04);
  background: ${token.surface}; color: ${token.inkFaint}; min-height: 46px;
  &[data-focused] { border-color: ${token.accent}; box-shadow: 0 0 0 4px rgba(194,37,92,.12); }
  input {
    flex: 1; border: 0; outline: 0; background: transparent; font: inherit;
    font-size: 15px; color: ${token.ink}; min-width: 0; padding: 12px 0;
    &::placeholder { color: ${token.inkFaint}; }
    &::-webkit-search-cancel-button { display: none; }
  }
`

import {
  Select as AriaSelect, SelectValue, Popover as AriaPopover,
  ListBox as AriaListBox, ListBoxItem as AriaListBoxItem,
} from 'react-aria-components'
import { ChevronDown } from 'lucide-react'

const SelectRoot = styled(AriaSelect)`display: flex; flex-direction: column; gap: 6px; min-width: 0;`
const SelectButton = styled(AriaButton)`
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  border: 1px solid ${token.line}; border-radius: 12px; padding: 10px 11px; height: 46px; min-height: 46px;
  background: ${token.surface}; color: ${token.ink}; font: inherit; font-weight: 600; font-size: 13.5px; letter-spacing: -.01em;
  cursor: pointer; width: 100%; transition: border-color .15s ease, box-shadow .15s ease;
  &[data-hovered] { border-color: ${token.inkFaint}; }
  &[aria-expanded='true'] { border-color: ${token.accent}; box-shadow: 0 0 0 4px rgba(194,37,92,.12); }
  &[aria-expanded='true'] svg { transform: rotate(180deg); }
  &[data-focus-visible] { outline: 3px solid rgba(194,37,92,.4); outline-offset: 2px; }
  svg { color: ${token.inkFaint}; flex: none; transition: transform .18s ease; }
  .select-text { flex: 1; min-width: 0; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25; }
  .select-value-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`
const SelectPopover = styled(AriaPopover)`
  background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 16px;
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
