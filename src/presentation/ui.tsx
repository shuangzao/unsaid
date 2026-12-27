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

/** Token warna Unsaid: kertas hangat, tinta cokelat, satu aksen terracotta. */
export const token = {
  paper: '#E9E6DE',
  surface: '#FCFBF6',
  ink: '#141311',
  inkSoft: '#4C4A44',
  inkFaint: '#85827A',
  line: '#CFCBC0',
  lineStrong: '#141311',
  accent: '#141311',
  accentDark: '#000000',
  accentSoft: '#E4E1D7',
  danger: '#A62B1F',
}
/** Tekstur serat kertas ringan (SVG turbulence, tanpa gambar berat). */
export const instagramGradient = 'linear-gradient(45deg, #FEDA75 0%, #FA7E1E 28%, #D62976 55%, #962FBF 80%, #4F5BD5 100%)'
export const paperTexture = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.05 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E")`

export const PrimaryButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border: 1.5px solid ${token.ink}; border-radius: 2px; padding: 12px 20px;
  background: ${instagramGradient}; color: #FFFFFF; text-shadow: 0 1px 2px rgba(20,19,17,.35); font: inherit; font-weight: 700; font-size: 15px;
  cursor: pointer; min-height: 46px;
  &[data-hovered] { filter: saturate(1.15) brightness(1.03); }
  &[data-pressed] { transform: translateY(1px); }
  &[data-disabled] { opacity: .55; cursor: default; }
  &[data-focus-visible] { outline: 3px solid rgba(20,19,17,.45); outline-offset: 2px; }
`
export const GhostButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  border: 1px solid ${token.lineStrong}; border-radius: 2px; padding: 11px 18px;
  background: transparent; color: ${token.ink}; font: inherit; font-weight: 600; font-size: 14.5px;
  cursor: pointer; min-height: 44px;
  &[data-hovered] { background: ${token.surface}; border-color: ${token.inkFaint}; }
  &[data-disabled] { opacity: .55; }
  &[data-focus-visible] { outline: 3px solid rgba(20,19,17,.45); outline-offset: 2px; }
`
export const QuietButton = styled(AriaButton)`
  display: inline-flex; align-items: center; gap: 6px;
  border: 0; background: none; padding: 6px 4px; color: ${token.accent};
  font: inherit; font-weight: 700; font-size: 13.5px; cursor: pointer;
  &[data-hovered] { text-decoration: underline; }
  &[data-focus-visible] { outline: 3px solid rgba(20,19,17,.45); outline-offset: 2px; border-radius: 2px; }
`
export const IconButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  border: 0; background: none; border-radius: 2px; padding: 8px; min-width: 38px; min-height: 38px;
  color: ${token.inkSoft}; font: inherit; font-weight: 600; font-size: 13px; cursor: pointer;
  &[data-hovered] { background: rgba(20,19,17,.07); color: ${token.ink}; }
  &[data-focus-visible] { outline: 3px solid rgba(20,19,17,.45); outline-offset: 1px; }
`
export const Chip = styled(AriaToggleButton)`
  display: inline-flex; align-items: center; gap: 6px; min-height: 38px;
  border: 1px solid ${token.line}; border-radius: 2px; padding: 7px 14px;
  background: transparent; color: ${token.inkSoft}; font: inherit; font-weight: 600; font-size: 13.5px; cursor: pointer;
  &[data-hovered] { border-color: ${token.lineStrong}; color: ${token.ink}; }
  &[data-selected] { background: ${instagramGradient}; border-color: ${token.ink}; color: #FFFFFF; }
  &[data-focus-visible] { outline: 3px solid rgba(20,19,17,.45); outline-offset: 2px; }
`
export const Field = styled(AriaTextField)`
  display: flex; flex-direction: column; gap: 7px;
`
export const FieldLabel = styled(AriaLabel)`
  font-size: 12px; font-weight: 800; letter-spacing: .07em; text-transform: uppercase; color: ${token.inkFaint};
`
const inputCss = `
  width: 100%; border: 1px solid ${token.lineStrong}; border-radius: 2px;
  padding: 12px 14px; font: inherit; font-size: 15px; background: ${token.surface}; color: ${token.ink};
  outline: none;
  &[data-focused] { border-color: ${token.accent}; box-shadow: 0 0 0 3px rgba(20,19,17,.14); }
  &::placeholder { color: ${token.inkFaint}; }
`
export const TextInput = styled(AriaInput)`${inputCss}`
export const TextAreaInput = styled(AriaTextArea)`
  ${inputCss}
  line-height: 1.6; resize: vertical; min-height: 118px;
`
export const SearchBox = styled(AriaSearchField)`
  flex: 1; display: flex; align-items: center; gap: 9px;
  border: 1px solid ${token.lineStrong}; border-radius: 2px; padding: 0 14px;
  background: ${token.surface}; color: ${token.inkFaint}; min-height: 46px;
  &[data-focused] { border-color: ${token.accent}; box-shadow: 0 0 0 3px rgba(20,19,17,.14); }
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
  border: 1px solid ${token.lineStrong}; border-radius: 2px; padding: 10px 13px; min-height: 44px;
  background: ${token.surface}; color: ${token.ink}; font: inherit; font-weight: 600; font-size: 14px;
  cursor: pointer; width: 100%;
  &[data-hovered] { border-color: ${token.inkFaint}; }
  &[data-focus-visible] { outline: 3px solid rgba(20,19,17,.45); outline-offset: 2px; }
  svg { color: ${token.inkFaint}; flex: none; }
  span { text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`
const SelectPopover = styled(AriaPopover)`
  background: ${token.surface}; border: 1.5px solid ${token.ink}; border-radius: 2px;
  box-shadow: 6px 6px 0 rgba(20,19,17,.9), 0 16px 40px rgba(20,19,17,.28); padding: 6px; min-width: var(--trigger-width);
  max-height: 320px; overflow-y: auto; outline: none;
`
const SelectList = styled(AriaListBox)`outline: none; display: flex; flex-direction: column;`
const SelectItem = styled(AriaListBoxItem)`
  padding: 10px 12px; border-radius: 2px; font-size: 14px; font-weight: 550; color: ${token.ink};
  cursor: pointer; outline: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  &[data-focused] { background: ${token.paper}; }
  &[data-selected] { color: ${token.accentDark}; font-weight: 750; }
  &[data-selected]::after { content: '✓'; color: #D62976; font-weight: 800; }
`

export function FilterSelect({ label, value, options, onChange }: {
  label: string
  value: string
  options: { id: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <SelectRoot aria-label={label} selectedKey={value} onSelectionChange={(key) => onChange(String(key))}>
      <FieldLabel>{label}</FieldLabel>
      <SelectButton>
        <SelectValue />
        <ChevronDown size={16} aria-hidden="true" />
      </SelectButton>
      <SelectPopover>
        <SelectList>
          {options.map((o) => <SelectItem key={o.id} id={o.id} textValue={o.label}>{o.label}</SelectItem>)}
        </SelectList>
      </SelectPopover>
    </SelectRoot>
  )
}
