'use client'

import { useState, useRef, useMemo, useEffect } from 'react'
import { Search, Upload, Smile, Shapes, X, Loader2, Globe } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  EMOJIS, ICONS, EMOJI_CATEGORIES,
  emojiToImageUrl, iconToImageUrl, searchEntries,
} from './imageLibrary'

interface Props {
  open: boolean
  onClose: () => void
  onPick: (url: string) => void
}

type Tab = 'emoji' | 'icon' | 'upload'

// Convert Iconify search result name (e.g. "mdi:plus") → fetchable SVG URL.
function iconifyUrl(name: string, color: string): string {
  const slug = name.replace(':', '/')
  const c = color.replace('#', '%23')
  return `https://api.iconify.design/${slug}.svg?color=${c}`
}

export default function ImagePicker({ open, onClose, onPick }: Props) {
  const [tab, setTab] = useState<Tab>('emoji')
  const [query, setQuery] = useState('')
  const [emojiCat, setEmojiCat] = useState<string>('all')
  const [iconColor, setIconColor] = useState('#1F2937')
  const [busy, setBusy] = useState(false)
  const [onlineResults, setOnlineResults] = useState<string[]>([])
  const [searchingOnline, setSearchingOnline] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const emojis = useMemo(() => {
    const filtered = emojiCat === 'all' ? EMOJIS : EMOJIS.filter(e => e.category === emojiCat)
    return searchEntries(filtered, query)
  }, [query, emojiCat])

  const icons = useMemo(() => searchEntries(ICONS, query), [query])

  // ── Debounced Iconify search across 100k+ open-source icons ──
  useEffect(() => {
    if (!open || tab !== 'icon' || !query.trim()) {
      setOnlineResults([])
      return
    }
    const q = query.trim()
    if (q.length < 2) return
    setSearchingOnline(true)
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=64`, { signal: ctrl.signal })
        if (!r.ok) { setOnlineResults([]); return }
        const data = await r.json() as { icons?: string[] }
        // De-dupe against curated lucide icons we already show
        const curatedSet = new Set(ICONS.map(i => `lucide:${i.name}`))
        const filtered = (data.icons || []).filter(n => !curatedSet.has(n))
        setOnlineResults(filtered)
      } catch {
        setOnlineResults([])
      } finally {
        setSearchingOnline(false)
      }
    }, 350)
    return () => { ctrl.abort(); clearTimeout(t) }
  }, [query, tab, open])

  function pickEmoji(e: string) {
    onPick(emojiToImageUrl(e))
    onClose()
  }

  function pickIcon(name: string) {
    onPick(iconToImageUrl(name, iconColor))
    onClose()
  }

  function pickOnlineIcon(name: string) {
    onPick(iconifyUrl(name, iconColor))
    onClose()
  }

  async function handleUpload(files: FileList | null) {
    if (!files || !files[0]) return
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('image', files[0])
      const res = await fetch('/api/worksheets/upload-image', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Upload failed'); return }
      onPick(data.url)
      onClose()
      toast.success('Image uploaded')
    } finally { setBusy(false) }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[85vh] flex flex-col"
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center gap-3">
          <h2 className="font-bold text-gray-900">Pick an Image</h2>
          <div className="flex-1" />
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 bg-gray-50 px-2">
          {[
            { id: 'emoji' as Tab, label: 'Emoji', icon: <Smile className="w-4 h-4" /> },
            { id: 'icon' as Tab, label: 'Icons', icon: <Shapes className="w-4 h-4" /> },
            { id: 'upload' as Tab, label: 'Upload', icon: <Upload className="w-4 h-4" /> },
          ].map(t => (
            <button key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
                tab === t.id
                  ? 'border-indigo-600 text-indigo-700 bg-white'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Search bar (emoji/icon) */}
        {tab !== 'upload' && (
          <div className="p-3 border-b border-gray-100 flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                placeholder={tab === 'emoji'
                  ? 'Search emoji — apple, frog, plus, triangle…'
                  : 'Search 100,000+ icons — calculator, book, fraction, ruler…'}
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="input-field pl-9 py-2 text-sm"
              />
            </div>
            {tab === 'icon' && (
              <label className="flex items-center gap-2 text-xs text-gray-500 flex-shrink-0">
                Color
                <input type="color" value={iconColor} onChange={e => setIconColor(e.target.value)}
                  className="w-10 h-8 border border-gray-200 rounded cursor-pointer" />
              </label>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {tab === 'emoji' && (
            <>
              {/* Category chips */}
              <div className="px-3 py-2 flex gap-1.5 overflow-x-auto sticky top-0 bg-white border-b border-gray-50 z-10">
                {(['all', ...EMOJI_CATEGORIES] as string[]).map(c => (
                  <button key={c} onClick={() => setEmojiCat(c)}
                    className={`flex-shrink-0 px-2.5 py-1 text-xs font-semibold rounded-full transition-colors ${
                      emojiCat === c ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}>
                    {c === 'all' ? 'All' : c}
                  </button>
                ))}
              </div>
              {emojis.length === 0 ? (
                <div className="p-12 text-center text-gray-400">
                  No emoji match &ldquo;{query}&rdquo;
                </div>
              ) : (
                <div className="p-3 grid grid-cols-8 sm:grid-cols-10 gap-1">
                  {emojis.map(e => (
                    <button key={e.emoji + e.category}
                      onClick={() => pickEmoji(e.emoji)}
                      title={e.keywords.split(' ').slice(0, 3).join(' ')}
                      className="aspect-square flex items-center justify-center text-2xl rounded-lg hover:bg-indigo-50 transition-colors"
                    >
                      {e.emoji}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'icon' && (
            <>
              {icons.length === 0 && onlineResults.length === 0 && !searchingOnline && (
                <div className="p-12 text-center text-gray-400">
                  No icon matches &ldquo;{query}&rdquo;
                </div>
              )}
              {icons.length > 0 && (
                <>
                  <div className="px-3 pt-3 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    Curated · {icons.length}
                  </div>
                  <div className="p-3 grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                    {icons.map(ic => (
                      <button key={ic.name}
                        onClick={() => pickIcon(ic.name)}
                        title={ic.keywords.split(' ').slice(0, 3).join(' ')}
                        className="aspect-square flex flex-col items-center justify-center rounded-lg hover:bg-indigo-50 border border-gray-100 p-2 transition-colors"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={iconToImageUrl(ic.name, iconColor)} alt={ic.name}
                          className="w-7 h-7 object-contain" loading="lazy" />
                        <span className="text-[9px] text-gray-400 mt-0.5 truncate w-full text-center">{ic.name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {(searchingOnline || onlineResults.length > 0) && query.trim() && (
                <>
                  <div className="px-3 pt-2 text-[11px] font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3 h-3" /> Iconify · {searchingOnline ? '…' : onlineResults.length}
                  </div>
                  {searchingOnline ? (
                    <div className="p-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-indigo-500" /></div>
                  ) : (
                    <div className="p-3 grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                      {onlineResults.map(name => (
                        <button key={name}
                          onClick={() => pickOnlineIcon(name)}
                          title={name}
                          className="aspect-square flex flex-col items-center justify-center rounded-lg hover:bg-indigo-50 border border-gray-100 p-2 transition-colors"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={iconifyUrl(name, iconColor)} alt={name}
                            className="w-7 h-7 object-contain" loading="lazy" />
                          <span className="text-[8px] text-gray-400 mt-0.5 truncate w-full text-center">{name.split(':')[1]}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {tab === 'upload' && (
            <div className="p-8">
              <div
                onClick={() => !busy && fileRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); if (!busy) handleUpload(e.dataTransfer.files) }}
                className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-colors ${
                  busy ? 'border-indigo-300 bg-indigo-50' : 'border-gray-300 hover:border-indigo-400 hover:bg-indigo-50/30'
                }`}
              >
                {busy ? (
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                    <p className="font-semibold text-indigo-600">Uploading…</p>
                  </div>
                ) : (
                  <>
                    <Upload className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="font-bold text-gray-700 mb-1">Drop your image here</p>
                    <p className="text-xs text-gray-400">or click to browse — PNG, JPG, SVG, WebP, GIF</p>
                  </>
                )}
              </div>
              <input ref={fileRef} type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.svg" className="hidden"
                onChange={e => { handleUpload(e.target.files); e.target.value = '' }} />
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="p-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-500 text-center">
          {tab === 'emoji' && <>💡 Tip: pick the <strong>Math</strong> category for ➕ ➖ 🧮 📐 🔢 and shapes</>}
          {tab === 'icon' && <>💡 Tip: type to search 100,000+ icons (Material, Bootstrap, Tabler, FontAwesome…). Color picker recolours both curated and online icons.</>}
          {tab === 'upload' && <>💡 Tip: max 10 MB. PNG with transparency works best on top of worksheets.</>}
        </div>
      </div>
    </div>
  )
}
