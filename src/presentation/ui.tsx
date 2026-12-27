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
  paper: '#FAF6EF',
  surface: '#FFFDF8',
  ink: '#2E2118',
  inkSoft: '#6E5B4C',
  inkFaint: '#9A8572',
  line: '#E7DAC6',
  lineStrong: '#D8C4A6',
  accent: '#B84A2B',
  accentDark: '#96401F',
  accentSoft: '#F6E3D6',
  danger: '#9A3412',
}

export const PrimaryButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  border: 1px solid ${token.accent}; border-radius: 10px; padding: 12px 20px;
  background: ${token.accent}; color: #FFF9F2; font: inherit; font-weight: 700; font-size: 15px;
  cursor: pointer; min-height: 46px;
  &[data-hovered] { background: ${token.accentDark}; }
  &[data-pressed] { transform: translateY(1px); }
  &[data-disabled] { opacity: .55; cursor: default; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 2px; }
`
export const GhostButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  border: 1px solid ${token.lineStrong}; border-radius: 10px; padding: 11px 18px;
  background: transparent; color: ${token.ink}; font: inherit; font-weight: 600; font-size: 14.5px;
  cursor: pointer; min-height: 44px;
  &[data-hovered] { background: ${token.surface}; border-color: ${token.inkFaint}; }
  &[data-disabled] { opacity: .55; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 2px; }
`
export const QuietButton = styled(AriaButton)`
  display: inline-flex; align-items: center; gap: 6px;
  border: 0; background: none; padding: 6px 4px; color: ${token.accent};
  font: inherit; font-weight: 700; font-size: 13.5px; cursor: pointer;
  &[data-hovered] { text-decoration: underline; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 2px; border-radius: 6px; }
`
export const IconButton = styled(AriaButton)`
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  border: 0; background: none; border-radius: 8px; padding: 8px; min-width: 38px; min-height: 38px;
  color: ${token.inkSoft}; font: inherit; font-weight: 600; font-size: 13px; cursor: pointer;
  &[data-hovered] { background: rgba(46,33,24,.06); color: ${token.ink}; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 1px; }
`
export const Chip = styled(AriaToggleButton)`
  display: inline-flex; align-items: center; gap: 6px; min-height: 38px;
  border: 1px solid ${token.line}; border-radius: 999px; padding: 7px 14px;
  background: transparent; color: ${token.inkSoft}; font: inherit; font-weight: 600; font-size: 13.5px; cursor: pointer;
  &[data-hovered] { border-color: ${token.lineStrong}; color: ${token.ink}; }
  &[data-selected] { background: ${token.ink}; border-color: ${token.ink}; color: ${token.paper}; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 2px; }
`
export const Field = styled(AriaTextField)`
  display: flex; flex-direction: column; gap: 7px;
`
export const FieldLabel = styled(AriaLabel)`
  font-size: 12px; font-weight: 800; letter-spacing: .07em; text-transform: uppercase; color: ${token.inkFaint};
`
const inputCss = `
  width: 100%; border: 1px solid ${token.lineStrong}; border-radius: 10px;
  padding: 12px 14px; font: inherit; font-size: 15px; background: ${token.surface}; color: ${token.ink};
  outline: none;
  &[data-focused] { border-color: ${token.accent}; box-shadow: 0 0 0 3px rgba(184,74,43,.16); }
  &::placeholder { color: ${token.inkFaint}; }
`
export const TextInput = styled(AriaInput)`${inputCss}`
export const TextAreaInput = styled(AriaTextArea)`
  ${inputCss}
  line-height: 1.6; resize: vertical; min-height: 118px;
`
export const SearchBox = styled(AriaSearchField)`
  flex: 1; display: flex; align-items: center; gap: 9px;
  border: 1px solid ${token.lineStrong}; border-radius: 10px; padding: 0 14px;
  background: ${token.surface}; color: ${token.inkFaint}; min-height: 46px;
  &[data-focused] { border-color: ${token.accent}; box-shadow: 0 0 0 3px rgba(184,74,43,.16); }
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
  border: 1px solid ${token.lineStrong}; border-radius: 10px; padding: 10px 13px; min-height: 44px;
  background: ${token.surface}; color: ${token.ink}; font: inherit; font-weight: 600; font-size: 14px;
  cursor: pointer; width: 100%;
  &[data-hovered] { border-color: ${token.inkFaint}; }
  &[data-focus-visible] { outline: 3px solid rgba(184,74,43,.35); outline-offset: 2px; }
  svg { color: ${token.inkFaint}; flex: none; }
  span { text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`
const SelectPopover = styled(AriaPopover)`
  background: ${token.surface}; border: 1px solid ${token.line}; border-radius: 12px;
  box-shadow: 0 16px 40px rgba(46,33,24,.16); padding: 6px; min-width: var(--trigger-width);
  max-height: 320px; overflow-y: auto; outline: none;
`
const SelectList = styled(AriaListBox)`outline: none; display: flex; flex-direction: column;`
const SelectItem = styled(AriaListBoxItem)`
  padding: 10px 12px; border-radius: 8px; font-size: 14px; font-weight: 550; color: ${token.ink};
  cursor: pointer; outline: none; display: flex; align-items: center; justify-content: space-between; gap: 12px;
  &[data-focused] { background: ${token.paper}; }
  &[data-selected] { color: ${token.accentDark}; font-weight: 750; }
  &[data-selected]::after { content: '✓'; color: ${token.accent}; font-weight: 800; }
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
