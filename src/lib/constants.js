// ── Odkazy a kontakty (jediné místo, kde se mění) ─────────────────────────────
export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/siderro'
export const REPORT_EMAIL = 'tipy@rodinnevstupne.cz' // tipy a opravy (schránka u hostingu, zpracování viz docs/ops/tipy.md)
// Kanonická adresa webu: env VITE_SITE_URL (nastaví vite.config.js ze SITE_URL), výchozí https://rodinnevstupne.cz
export const SITE_URL = (import.meta.env?.VITE_SITE_URL || 'https://rodinnevstupne.cz').replace(/\/$/, '')

export function reportMailto(subject = 'Nahlášení místa nebo opravy', body = '') {
  const q = new URLSearchParams({ subject, body }).toString().replace(/\+/g, '%20')
  return `mailto:${REPORT_EMAIL}?${q}`
}

// ── 14 krajů ČR (primární filtr) ─────────────────────────────────────────────
export const KRAJE = [
  'Praha',
  'Středočeský',
  'Jihočeský',
  'Plzeňský',
  'Karlovarský',
  'Ústecký',
  'Liberecký',
  'Královéhradecký',
  'Pardubický',
  'Vysočina',
  'Jihomoravský',
  'Olomoucký',
  'Zlínský',
  'Moravskoslezský',
]

// Slug kraje pro adresy /kraj/<slug>/ (bez diakritiky) a plný název pro nadpisy
export const slugify = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const krajSlug = (k) => slugify(k)
export const krajBySlug = (slug) => KRAJE.find((k) => krajSlug(k) === slug) || null
export const krajFull = (k) => (k === 'Praha' ? 'Praha' : k === 'Vysočina' ? 'Kraj Vysočina' : `${k} kraj`)
// „v Jihomoravském kraji“, „v Praze“, „na Vysočině“
export function krajLocative(k) {
  if (k === 'Praha') return 'v Praze'
  if (k === 'Vysočina') return 'na Vysočině'
  const prep = k === 'Středočeský' || k === 'Zlínský' ? 've' : 'v'
  return `${prep} ${k.replace(/ý$/, 'ém')} kraji`
}

// Sousední kraje (pro „V sousedních krajích“, když je výsledků málo)
export const NEIGHBORS = {
  Praha: ['Středočeský'],
  Středočeský: ['Praha', 'Ústecký', 'Liberecký', 'Královéhradecký', 'Pardubický', 'Vysočina', 'Jihočeský', 'Plzeňský'],
  Jihočeský: ['Plzeňský', 'Středočeský', 'Vysočina', 'Jihomoravský'],
  Plzeňský: ['Karlovarský', 'Ústecký', 'Středočeský', 'Jihočeský'],
  Karlovarský: ['Plzeňský', 'Ústecký'],
  Ústecký: ['Karlovarský', 'Plzeňský', 'Středočeský', 'Liberecký'],
  Liberecký: ['Ústecký', 'Středočeský', 'Královéhradecký'],
  Královéhradecký: ['Liberecký', 'Středočeský', 'Pardubický'],
  Pardubický: ['Královéhradecký', 'Středočeský', 'Vysočina', 'Jihomoravský', 'Olomoucký'],
  Vysočina: ['Středočeský', 'Pardubický', 'Jihomoravský', 'Jihočeský'],
  Jihomoravský: ['Jihočeský', 'Vysočina', 'Pardubický', 'Olomoucký', 'Zlínský'],
  Olomoucký: ['Pardubický', 'Jihomoravský', 'Zlínský', 'Moravskoslezský'],
  Zlínský: ['Jihomoravský', 'Olomoucký', 'Moravskoslezský'],
  Moravskoslezský: ['Olomoucký', 'Zlínský'],
}

// ── Kategorie míst ───────────────────────────────────────────────────────────
export const CATEGORIES = [
  { value: 'zoo', label: 'Zoo' },
  { value: 'aquapark', label: 'Aquapark' },
  { value: 'hrad', label: 'Hrad / zámek' },
  { value: 'muzeum', label: 'Muzeum' },
  { value: 'zabavni_park', label: 'Zábavní park' },
  { value: 'science', label: 'Science centrum' },
  { value: 'priroda', label: 'Příroda / stezka' },
  { value: 'sport', label: 'Sport / bazén' },
  { value: 'jine', label: 'Jiné' },
]

export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]))

// ── Úrovně míst (klíče jsou interní; v UI jen ikona + počet dětí, názvy úrovní nepoužíváme) ──
// name = interní/kampaňový název (brand/brand.md), na webu se neukazuje.
export const TIERS = {
  gold: { key: 'gold', name: 'Všichni dovnitř', label: 'neomezeně dětí + 2 dospělí', short: '∞', rank: 3 },
  silver: { key: 'silver', name: 'Plná posádka', label: '5 dětí + 2 dospělí', short: '5', rank: 2 },
  base: { key: 'base', name: 'Čtyřlístek', label: '4 děti + 2 dospělí', short: '4', rank: 1 },
  three: { key: 'three', name: '3 děti + 2 dospělí', label: '3 děti + 2 dospělí', short: '3', rank: 0 },
}

// „Děti zdarma“: rodinná vstupenka se nekupuje, platí se jen dospělí
export const kidsFree = (v) => v?.family_policy === 'unlimited' && v.price_family == null && v.price_child === 0

// Text odznaku, všude stejný zápis „počet dětí + dospělí“: „4 děti + 2 dospělí“,
// „neomezeně dětí do 15 let + 2 dospělí“, „3–4 děti + 2 dospělí“ (od 3 dětí).
// Kde se rodinná vstupenka nekupuje a děti mají vstup zdarma: „děti zdarma“.
export function tierLabel(v) {
  const t = tierOf(v)
  if (!t) return null
  const a = pluralAdults(v.adults_in_family_ticket || 2)
  const age = v.kids_age_limit ? ` do ${v.kids_age_limit} let` : ''
  if (t.key === 'gold') {
    if (kidsFree(v)) return v.kids_age_limit ? `děti do ${v.kids_age_limit} let zdarma` : 'děti zdarma'
    return v.min_children > 1 ? `neomezeně dětí (od ${v.min_children}) + ${a}` : `neomezeně dětí${age} + ${a}`
  }
  const max = Number(v.max_children)
  return v.min_children > 1 && v.min_children < max ? `${v.min_children}–${pluralKids(max)} + ${a}` : `${pluralKids(max)} + ${a}`
}

// Odznak jako typografický zámek: velké číslo dětí + dvouřádkový popisek („4“ / „děti“ / „+ 2 dospělí“).
// Čte se stejně jako tierLabel, jen rozdělené na části. Neomezeně = „∞“.
export function tierParts(v) {
  const t = tierOf(v)
  if (!t) return null
  const a = `+ ${pluralAdults(v.adults_in_family_ticket || 2)}`
  const age = v.kids_age_limit ? ` do ${v.kids_age_limit} let` : ''
  if (t.key === 'gold') {
    if (kidsFree(v)) return { n: '∞', kids: `dětí${age}`, rest: 'zdarma' }
    return { n: '∞', kids: v.min_children > 1 ? `dětí (od ${v.min_children})` : `dětí${age}`, rest: a }
  }
  const max = Number(v.max_children)
  const word = max >= 5 ? 'dětí' : 'děti'
  return { n: v.min_children > 1 && v.min_children < max ? `${v.min_children}–${max}` : String(max), kids: word, rest: a }
}

// Výběr „Kolik vás pojede?“ (?deti=N): počet dětí v rodině, ne typ vstupenky.
// Ukáže místa, kde jedna rodinná vstupenka pokryje N dětí (kumulativně, včetně neomezených).
// Poslední volba je „6 a víc“: pro 6+ dětí vychází prakticky jen neomezené vstupenky.
// Výjimka: vstupenka pro 4 děti s doplatkem za další dítě se ukáže i pro 5 (cena i s doplatkem).
export const KIDS_CHOICES = [3, 4, 5, 6]
export const kidsChoiceOf = (n) => (n == null ? null : n >= 6 ? 6 : KIDS_CHOICES.includes(n) ? n : null)
// Staré odkazy ?vstupenka=3|4|5|vsechny
export const legacyTicketKids = (s) => ({ 3: 3, 4: 4, 5: 5, vsechny: 6 })[s] || null
export function ticketCovers(v, t) {
  if (!t) return true
  if (v.family_policy === 'unlimited') return true
  if (v.max_children == null) return false
  if (v.extra_child_price != null && Number(v.max_children) + 1 >= t.min) return true
  return Number(v.max_children) >= t.min
}
export const parseKids = (s) => {
  const n = Number(s)
  return Number.isInteger(n) && n >= 1 && n <= 15 ? n : null
}

// Deterministický výpočet úrovně (shodný se scripts/build-data.mjs)
export function computeTier(v) {
  if (!v) return null
  if (v.family_policy === 'unlimited') return 'gold'
  const max = v.max_children == null ? null : Number(v.max_children)
  if (max != null && max >= 5) return 'silver'
  if (max === 4) return 'base'
  if (max === 3) return 'three'
  return null
}

export function tierOf(v) {
  return TIERS[v?.tier] || TIERS[computeTier(v)] || null
}

// Výhrady („na co si dát pozor“). Pole `conditions` v datech je seznam kódů nebo objektů {code, note}:
//   "rodinny_pas"  nebo  { "code": "jine", "note": "Rodinná vstupenka (660 Kč) je jen pro 1–3 děti do 18 let." }
// Povolené kódy hlídá scripts/build-data.mjs. Úroveň zvyšuje jen doklad_rodiny, ostatní jsou jen upozornění.
// K nim se dopočítávají výhrady z ostatních polí (nízký věk dětí zdarma, minimum dětí), aby nešly zapomenout.
// label = krátký štítek na kartu (do ~25 znaků), text = poctivá věta do detailu.
export const CONDITIONS = {
  doklad_rodiny: { label: 'jen pro jednu rodinu', text: 'Na pokladně můžou chtít doložit, že jste jedna rodina.' },
  rodinny_pas: { label: 's Rodinným pasem levněji', text: 'S Rodinným pasem vyjde vstupné ještě výhodněji.' },
  jen_volna_prohlidka: { label: 'jen volná prohlídka', text: 'Rodinné vstupné platí jen na volnou prohlídku bez průvodce.' },
  jen_cast_arealu: { label: 'jen část areálu', text: 'Rodinné vstupné nebo vstup zdarma platí jen pro část areálu.' },
  jen_nektere_dny: { label: 'jen v některé dny', text: 'Rodinné vstupné platí jen v některé dny nebo časy.' },
  jine: { label: 'zvláštní podmínky', text: '' },
}
// Seřazeno od nejdůležitější: kvůli čemu může rodina u pokladny platit víc, než čeká
export function caveats(v) {
  if (!v) return []
  const out = []
  if (v.family_policy === 'unlimited' && v.kids_age_limit != null && v.kids_age_limit < 15) {
    out.push({ code: 'vek', label: `zdarma jen do ${v.kids_age_limit} let`,
      text: `Bez omezení počtu platí jen pro děti do ${v.kids_age_limit} let. Starší děti platí běžné vstupné.` })
  }
  if (v.min_children > 1) out.push({ code: 'min_deti', label: `až od ${v.min_children} dětí`, text: `Rodinná vstupenka platí, až když jedou aspoň ${pluralKids(v.min_children)}.` })
  for (const c of v.conditions || []) {
    const code = typeof c === 'string' ? c : c?.code
    const def = CONDITIONS[code]
    if (!def) continue
    const note = typeof c === 'object' && c.note ? c.note : ''
    const text = [def.text, note].filter(Boolean).join(' ')
    if (text) out.push({ code, label: def.label, text })
  }
  return out
}
export const conditionNotes = (v) => caveats(v).map((c) => c.text)

// Typy rodinného vstupného (používá admin)
export const FAMILY_POLICY = {
  unlimited: { label: 'Neomezeně dětí' },
  max_children: { label: 'Strop počtu dětí' },
  kids_free_age: { label: 'Děti do věku zdarma' },
  per_child: { label: 'Platí se za každé dítě' },
  none: { label: 'Bez rodinné výhody' },
}

// ── Formátování ──────────────────────────────────────────────────────────────
const nbsp = ' '
export function formatPrice(n) {
  if (n == null || Number.isNaN(Number(n))) return null
  return Number(n).toLocaleString('cs-CZ').replace(/\s/g, nbsp) + nbsp + 'Kč'
}

export function formatDate(iso) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return `${d.getDate()}.${nbsp}${d.getMonth() + 1}.${nbsp}${d.getFullYear()}`
}

// Stáří údaje: do 6 měsíců „fresh“, 6–12 „aging“, nad 12 „stale“ (zobrazit „Ověřte před návštěvou“)
export function dataAge(iso, now = new Date()) {
  if (!iso) return 'unknown'
  const months = (now - new Date(iso)) / (1000 * 60 * 60 * 24 * 30.44)
  if (months > 12) return 'stale'
  if (months > 6) return 'aging'
  return 'fresh'
}

export function pluralKids(n) {
  if (n === 1) return '1 dítě'
  if (n >= 2 && n <= 4) return `${n} děti`
  return `${n} dětí`
}
export function pluralAdults(n) {
  if (n === 1) return '1 dospělý'
  if (n >= 2 && n <= 4) return `${n} dospělí`
  return `${n} dospělých`
}

// Pro koho (4. pád): „pro 2 dospělé“, „pro 1 dospělého“
export function pluralAdultsAcc(n) {
  if (n === 1) return '1 dospělého'
  if (n >= 2 && n <= 4) return `${n} dospělé`
  return `${n} dospělých`
}

// Datum ceníku: „2026“ → „2026“, „2025-12“ → „12/2025“, „2025-12-01“ → „1. 12. 2025“
export function sourceDate(s) {
  if (!s) return null
  const m = String(s).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/)
  if (!m) return String(s)
  if (m[3]) return formatDate(s)
  return m[2] ? `${Number(m[2])}/${m[1]}` : m[1]
}

// Popis rodinné vstupenky jednou větou: „až 5 dětí + 2 dospělí“
export function familyTicketSummary(v) {
  const a = v.adults_in_family_ticket || 2
  const kids = v.family_policy === 'unlimited' ? 'neomezeně dětí' : `až ${pluralKids(v.max_children)}`
  const age = v.kids_age_limit ? ` do ${v.kids_age_limit} let` : ''
  return `${kids}${age} + ${pluralAdults(a)}`
}

// ── Kalkulačka „Kolik zaplatíme my?“ ────────────────────────────────────────
// Rodinná vstupenka se použije, jen když rodina splní její podmínky (počet dospělých i dětí).
// Doplatek za další dítě, sezónu nebo „platí jen N dětí“ počítáme jen z polí, která uvádí ceník
// (extra_child_price, price_family_offseason + season_months, paid_children); nic nedomýšlíme.
export const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec',
  'srpen', 'září', 'říjen', 'listopad', 'prosinec']
// 6. pád: „v lednu“
export const MONTHS_LOC = ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci',
  'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci']

// Rozsah měsíců slovy: [3,4,…,10] → „březen–říjen“, [11,12,1,2] → „listopad–únor“
export function monthRange(months) {
  if (!months || !months.length) return null
  const set = new Set(months)
  // začátek = měsíc, jehož předchůdce v seznamu není (seznam může přecházet přes Nový rok)
  const start = months.find((m) => !set.has(m === 1 ? 12 : m - 1)) ?? months[0]
  const end = months.find((m) => !set.has(m === 12 ? 1 : m + 1)) ?? months[months.length - 1]
  const contiguous = (((end - start + 12) % 12) + 1) === months.length
  return contiguous
    ? (start === end ? MONTHS[start - 1] : `${MONTHS[start - 1]}–${MONTHS[end - 1]}`)
    : months.map((m) => MONTHS[m - 1]).join(', ')
}

// Mimo sezónu? (jen když místo má mimosezónní rodinnou cenu)
export function isOffseason(v, month) {
  return !!(v.season_months && v.price_family_offseason != null && month && !v.season_months.includes(month))
}

export function isClosed(v, month) {
  return !!(v.closed_months && month && v.closed_months.includes(month))
}

export function calculate(v, adults, kids, month = null) {
  const pa = v.price_adult
  const pc = v.price_child
  const paidKids = v.paid_children != null ? Math.min(kids, v.paid_children) : kids
  const individual = pa != null && pc != null ? adults * pa + paidKids * pc : null

  const maxAdults = v.adults_in_family_ticket || 2
  const minKids = v.min_children || 1
  const unlimited = v.family_policy === 'unlimited'
  const over = !unlimited && v.max_children != null ? Math.max(0, kids - v.max_children) : 0
  const canTopUp = over > 0 && v.extra_child_price != null
  const kidsOk = unlimited || (v.max_children != null && (over === 0 || canTopUp))
  const adultsOk = adults <= maxAdults
  const familyApplies = kidsOk && adultsOk && kids >= minKids

  const offseason = isOffseason(v, month)
  const base = offseason ? v.price_family_offseason : v.price_family
  const extra = canTopUp ? over * v.extra_child_price : 0
  const family = familyApplies && base != null ? base + extra : null

  let reason = null
  if (!adultsOk) reason = `Rodinná vstupenka platí nejvýš pro ${pluralAdultsAcc(maxAdults)}.`
  else if (!kidsOk) reason = `Rodinná vstupenka platí nejvýš pro ${pluralKids(v.max_children)}.`
  else if (kids < minKids) reason = minKids > 1
    ? `Rodinná vstupenka platí až od ${minKids} dětí.`
    : 'Rodinná vstupenka počítá aspoň s jedním dítětem.'

  let best = null
  if (family != null && individual != null) best = family <= individual ? 'family' : 'individual'
  else if (family != null) best = 'family'
  else if (individual != null) best = 'individual'

  // Úsporu ukazujeme jen tam, kde jednotlivé a rodinné vstupné platí pro stejný rozsah
  const comparable = v.compare_ok !== false
  return { individual, family, familyApplies, reason, best, offseason, extra, extraKids: canTopUp ? over : 0,
    closed: isClosed(v, month), comparable,
    saving: comparable && family != null && individual != null ? individual - family : null }
}

// ── Rychlá odpověď pro kartu a hlavičku detailu ─────────────────────────────
// Kolik zaplatí typická velká rodina (2 + 4) v daném měsíci: levnější z rodinné a jednotlivých.
// Bez měsíce (prerender) počítá s hlavní sezónou.
export const QUOTE_KIDS = 4
export function familyQuote(v, month = null, kids = QUOTE_KIDS) {
  const r = calculate(v, 2, kids, month)
  const price = r.best === 'family' ? r.family : r.best === 'individual' ? r.individual : null
  return { price, kids, offseason: r.offseason && r.best === 'family', extraKids: r.extraKids, closed: r.closed,
    best: r.best, familyApplies: r.familyApplies }
}

// První otevřený měsíc po zavřeném období (6. pád: „v dubnu“)
export function reopensIn(v, month) {
  if (!isClosed(v, month)) return null
  for (let i = 1; i <= 12; i++) {
    const m = ((month - 1 + i) % 12) + 1
    if (!v.closed_months.includes(m)) return MONTHS_LOC[m - 1]
  }
  return null
}

// Podmínky rodinné vstupenky jako krátké štítky: „až 4 děti“, „od 3 dětí“, „děti do 15 let“, „do 3 let zdarma“
export function conditionChips(v) {
  const chips = []
  if (v.family_policy === 'unlimited') chips.push(v.min_children > 1 ? `od ${v.min_children} dětí, bez horní hranice` : 'neomezeně dětí')
  else chips.push(v.min_children > 1 ? `${v.min_children}–${pluralKids(v.max_children)}` : `až ${pluralKids(v.max_children)}`)
  if (v.kids_age_limit) chips.push(`děti do ${v.kids_age_limit} let`)
  if (v.kids_free_under) chips.push(`do ${v.kids_free_under} let zdarma`)
  if (v.extra_child_price != null) chips.push(`další dítě +${nbsp}${formatPrice(v.extra_child_price)}`)
  if (v.price_family_offseason != null && v.season_months) chips.push(`sezóna ${monthRange(v.season_months)}`)
  if (v.closed_months) chips.push(`zavřeno ${monthRange(v.closed_months)}`)
  return chips
}
