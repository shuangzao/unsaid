'use client'

/**
 * Rich editor TipTap untuk pengakuan: mention @ dan hashtag # berwarna
 * biru Threads dengan autocomplete popup.
 *
 * Sumber autocomplete (jalur resmi yang tersedia):
 * - Username Instagram yang pernah dimention di Unsaid (tersimpan di Neon),
 *   ditambah entri manual yang divalidasi format username Instagram.
 *   API publik Meta tidak mengizinkan pencarian username/hashtag Instagram
 *   bebas untuk aplikasi pihak ketiga, jadi akun tidak pernah dikarang.
 * - Nama samaran penulis Unsaid dan hashtag yang pernah dipakai di papan.
 */
import { useEffect, useRef } from 'react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Mention from '@tiptap/extension-mention'
import Placeholder from '@tiptap/extension-placeholder'
import { isValidInstagramUsername } from '@/src/domain/confession'

type SuggestionItem = { id: string; label: string; detail: string; kind: 'instagram' | 'alias' | 'hashtag' }

async function fetchSuggestions(type: string, q: string): Promise<{ value: string; label: string; detail: string }[]> {
  try {
    const res = await fetch(`/api/suggest?type=${type}&q=${encodeURIComponent(q)}`)
    const data = await res.json()
    return Array.isArray(data.suggestions) ? data.suggestions : []
  } catch {
    return []
  }
}

async function mentionItems(query: string): Promise<SuggestionItem[]> {
  const [ig, alias] = await Promise.all([
    fetchSuggestions('instagram', query),
    fetchSuggestions('mention', query),
  ])
  const items: SuggestionItem[] = [
    ...ig.map((s) => ({ id: s.value, label: s.value, detail: 'Instagram', kind: 'instagram' as const })),
    ...alias
      .filter((s) => !ig.some((i) => i.value === s.value))
      .map((s) => ({ id: s.value, label: s.value, detail: 'nama samaran', kind: 'alias' as const })),
  ]
  // Entri manual: hanya username berformat valid, tidak mengarang akun.
  if (query && isValidInstagramUsername(query) && !items.some((i) => i.label.toLowerCase() === query.toLowerCase())) {
    items.push({ id: query, label: query, detail: 'Mention Instagram', kind: 'instagram' })
  }
  return items.slice(0, 8)
}

async function hashtagItems(query: string): Promise<SuggestionItem[]> {
  const rows = await fetchSuggestions('hashtag', query)
  const items: SuggestionItem[] = rows.map((s) => ({
    id: s.value, label: s.value, detail: s.detail, kind: 'hashtag' as const,
  }))
  if (query && /^[A-Za-z0-9_]{2,30}$/.test(query) && !items.some((i) => i.label.toLowerCase() === query.toLowerCase())) {
    items.push({ id: query, label: query, detail: 'hashtag baru', kind: 'hashtag' })
  }
  return items.slice(0, 8)
}

/** Popup autocomplete gelap gaya Threads, dikendalikan keyboard + sentuh. */
function suggestionRender(char: '@' | '#') {
  return () => {
    let element: HTMLDivElement | null = null
    let items: SuggestionItem[] = []
    let selected = 0
    let command: ((item: SuggestionItem) => void) | null = null

    const paint = () => {
      if (!element) return
      element.innerHTML = ''
      if (!items.length) {
        const empty = document.createElement('div')
        empty.className = 'unsaid-suggestion-empty'
        empty.textContent = char === '@' ? 'Tidak ada saran. Ketik username Instagram yang valid.' : 'Tidak ada hashtag yang cocok.'
        element.appendChild(empty)
        return
      }
      items.forEach((item, index) => {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'unsaid-suggestion-item' + (index === selected ? ' is-selected' : '')
        const main = document.createElement('span')
        main.textContent = `${char}${item.label}`
        const detail = document.createElement('small')
        detail.textContent = item.detail
        button.append(main, detail)
        button.addEventListener('mousedown', (event) => {
          event.preventDefault()
          command?.(item)
        })
        element?.appendChild(button)
      })
    }
    const place = (rect: (() => DOMRect | null) | null | undefined) => {
      const box = rect?.()
      if (!element || !box) return
      element.style.left = `${Math.min(box.left, window.innerWidth - 280)}px`
      element.style.top = `${box.bottom + 6}px`
    }
    return {
      onStart: (props: any) => {
        items = props.items
        selected = 0
        command = (item) => props.command({ id: `${item.kind}:${item.id}`, label: item.label })
        element = document.createElement('div')
        element.className = 'unsaid-suggestion'
        element.setAttribute('role', 'listbox')
        document.body.appendChild(element)
        paint()
        place(props.clientRect)
      },
      onUpdate: (props: any) => {
        items = props.items
        selected = Math.min(selected, Math.max(0, items.length - 1))
        command = (item) => props.command({ id: `${item.kind}:${item.id}`, label: item.label })
        paint()
        place(props.clientRect)
      },
      onKeyDown: (props: any) => {
        if (props.event.key === 'ArrowDown') {
          selected = items.length ? (selected + 1) % items.length : 0
          paint()
          return true
        }
        if (props.event.key === 'ArrowUp') {
          selected = items.length ? (selected - 1 + items.length) % items.length : 0
          paint()
          return true
        }
        if (props.event.key === 'Enter' || props.event.key === 'Tab') {
          if (items[selected]) {
            command?.(items[selected])
            return true
          }
        }
        if (props.event.key === 'Escape') {
          element?.remove()
          element = null
          return true
        }
        return false
      },
      onExit: () => {
        element?.remove()
        element = null
      },
    }
  }
}

const Hashtag = Mention.extend({ name: 'hashtag' })

function docFromText(text: string) {
  const paragraphs = (text || '').split('\n').map((line) => {
    const content: any[] = []
    const parts = line.split(/([@#][A-Za-z0-9_.]{2,30})/g).filter(Boolean)
    for (const part of parts) {
      if (/^@/.test(part)) {
        content.push({ type: 'mention', attrs: { id: `alias:${part.slice(1)}`, label: part.slice(1) } })
      } else if (/^#/.test(part)) {
        content.push({ type: 'hashtag', attrs: { id: `hashtag:${part.slice(1)}`, label: part.slice(1) } })
      } else {
        content.push({ type: 'text', text: part })
      }
    }
    return { type: 'paragraph', content }
  })
  return { type: 'doc', content: paragraphs.length ? paragraphs : [{ type: 'paragraph' }] }
}

export default function ConfessionEditor({ value, onChange, placeholder }: {
  value: string
  onChange: (text: string, instagramMentions: string[]) => void
  placeholder: string
}) {
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const lastEmitted = useRef(value)

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false, blockquote: false, codeBlock: false,
        bulletList: false, orderedList: false, horizontalRule: false,
      }),
      Placeholder.configure({ placeholder }),
      Mention.configure({
        HTMLAttributes: { class: 'unsaid-mention' },
        renderText: ({ node }) => `@${node.attrs.label}`,
        suggestion: {
          char: '@',
          items: ({ query }: { query: string }) => mentionItems(query),
          render: suggestionRender('@'),
        },
      }),
      Hashtag.configure({
        HTMLAttributes: { class: 'unsaid-hashtag' },
        renderText: ({ node }) => `#${node.attrs.label}`,
        suggestion: {
          char: '#',
          items: ({ query }: { query: string }) => hashtagItems(query),
          render: suggestionRender('#'),
        },
      }),
    ],
    content: docFromText(value),
    editorProps: {
      attributes: {
        class: 'unsaid-editor',
        'aria-label': 'Pengakuan',
        role: 'textbox',
        'aria-multiline': 'true',
      },
    },
    onUpdate: ({ editor: current }: { editor: Editor }) => {
      const text = current.getText({ blockSeparator: '\n' })
      const instagramMentions: string[] = []
      current.state.doc.descendants((node) => {
        if (node.type.name === 'mention' && String(node.attrs.id || '').startsWith('instagram:')) {
          const username = String(node.attrs.label || '').toLowerCase()
          if (username && !instagramMentions.includes(username)) instagramMentions.push(username)
        }
        return true
      })
      lastEmitted.current = text
      onChangeRef.current(text, instagramMentions.slice(0, 5))
    },
  })

  // Sinkron dari luar (draf dimuat / form direset) tanpa mengacaukan kursor.
  useEffect(() => {
    if (!editor || value === lastEmitted.current) return
    if (editor.getText({ blockSeparator: '\n' }) === value) return
    lastEmitted.current = value
    editor.commands.setContent(docFromText(value), { emitUpdate: false })
  }, [editor, value])

  return <EditorContent editor={editor} />
}
