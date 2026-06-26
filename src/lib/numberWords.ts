const EN: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, thousand: 1000,
}

const HI: Record<string, number> = {
  shunya: 0, sunya: 0, sifar: 0, sifr: 0,
  ek: 1, eka: 1, do: 2, doh: 2, teen: 3, tin: 3,
  char: 4, chaar: 4, paanch: 5, panch: 5, pancha: 5,
  cheh: 6, chhe: 6, che: 6, chha: 6, saat: 7, sath: 7,
  aath: 8, aat: 8, nau: 9, nao: 9,
  das: 10, dus: 10, dasa: 10, gyarah: 11, gyaarah: 11,
  baarah: 12, barah: 12, terah: 13, teraah: 13,
  chaudah: 14, chaudaha: 14, pandrah: 15, pandraha: 15,
  solah: 16, satrah: 17, atharah: 18, athaarah: 18,
  unnees: 19, unnis: 19, bees: 20, biis: 20, bish: 20,
  pacchis: 25, pachchis: 25, pachees: 25, tees: 30,
  chalees: 40, chalis: 40, pachas: 50, pachaas: 50,
  saath: 60, sattar: 70, assi: 80, asi: 80, nabbe: 90,
  sau: 100, so: 100, hazaar: 1000, hazar: 1000,
}

const ALL: Record<string, number> = { ...EN, ...HI }

function tryParseSequence(tokens: string[]): number | null {
  let result = 0, current = 0, used = false
  for (const t of tokens) {
    const norm = t.toLowerCase().replace(/[^a-zÀ-ÿऀ-ॿ]/g, '')
    if (!norm) continue
    if (norm === 'and') continue
    const n = ALL[norm]
    if (n === undefined) return null
    used = true
    if (n >= 1000) { result += (current || 1) * n; current = 0 }
    else if (n === 100) { current = (current || 1) * 100 }
    else { current += n }
  }
  return used ? result + current : null
}

export function digitiseNumberWords(text: string): string {
  if (!text) return ''
  const tokens = text.split(/(\s+|[,;:.!?])/)
  const out: string[] = []
  let buf: string[] = []
  const flushBuf = () => {
    if (buf.length === 0) return
    const n = tryParseSequence(buf)
    out.push(n !== null ? String(n) : buf.join(''))
    buf = []
  }
  for (const tok of tokens) {
    const lc = tok.toLowerCase().replace(/[^a-zÀ-ÿऀ-ॿ]/g, '')
    if (lc && (ALL[lc] !== undefined || lc === 'and')) {
      if (lc === 'and' && buf.length === 0) { out.push(tok); continue }
      buf.push(tok)
    } else if (/^\s+$/.test(tok) && buf.length > 0) {
      buf.push(tok)
    } else {
      flushBuf()
      out.push(tok)
    }
  }
  flushBuf()
  return out.join('').replace(/\s+/g, ' ').trim()
}

export function normaliseSpeech(text: string): string {
  return digitiseNumberWords(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}
