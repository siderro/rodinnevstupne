// Ubytování (beta): ze scripts/candidates/stays.json (ručně psaný zdroj) vygeneruje src/data/stays.json.
// Zkontroluje povinná pole a kritérium zařazení (jednotka pro 6+ osob, nebo rodinná postel ≥ 240 cm),
// odmítne Booking a affiliate odkazy a dopočítá naše místa v okolí (near_venues) ze src/data/venues.json.
// Pravidla sekce: CLAUDE.md, plán docs/plan-ubytovani-beta.md. Spouští se v `npm run data`.
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(root, 'scripts', 'candidates', 'stays.json')
const VENUES = path.join(root, 'src', 'data', 'venues.json')
const OUT = path.join(root, 'src', 'data', 'stays.json')

const STAY_RADIUS_KM = 25
const MAX_NEAR = 6
const MIN_PERSONS = 6 // 4 děti + 2 dospělí
const MIN_BED_CM = 240
const KRAJE = ['Praha', 'Středočeský', 'Jihočeský', 'Plzeňský', 'Karlovarský', 'Ústecký', 'Liberecký',
  'Královéhradecký', 'Pardubický', 'Vysočina', 'Jihomoravský', 'Olomoucký', 'Zlínský', 'Moravskoslezský']
const TYPES = new Set(['apartman', 'chalupa', 'penzion', 'hotel', 'kemp', 'statek', 'fara'])
const TAGS = new Set(['rodinna_postel', 'v_arealu', 'cely_dum', 'kuchynka', 'male_deti_zdarma', 'postylka'])
const RESERVED = new Set(['tipy-komunity', 'clanky', 'kraj'])
const FORBIDDEN_URL = /booking\.com|[?&](aid|affiliate|partner|affid)=/i

// Vzdálenost vzdušnou čarou (km), stejně jako scripts/nearby/build.mjs
function km(a, b) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

const stays = JSON.parse(await readFile(SRC, 'utf8'))
const venues = JSON.parse(await readFile(VENUES, 'utf8'))
const venueBySlug = new Map(venues.map((v) => [v.slug, v]))

const errors = []
const warn = []
const seen = new Set()
const now = new Date()

for (const s of stays) {
  const id = s.slug || s.name || '(bez slugu)'
  const err = (m) => errors.push(`${id}: ${m}`)
  for (const f of ['slug', 'name', 'type', 'kraj', 'city', 'source_url', 'verified_at', 'sleeping']) if (!s[f]) err(`chybí ${f}`)
  if (s.lat == null || s.lng == null) err('chybí souřadnice')
  if (s.slug && !/^[a-z0-9-]+$/.test(s.slug)) err('slug smí mít jen a-z, 0-9 a pomlčky')
  if (seen.has(s.slug)) err('duplicitní slug')
  seen.add(s.slug)
  if (RESERVED.has(s.slug)) err('rezervovaný slug')
  if (!KRAJE.includes(s.kraj)) err(`neznámý kraj „${s.kraj}“`)
  if (!TYPES.has(s.type)) err(`neznámý typ „${s.type}“`)
  for (const t of s.tags || []) if (!TAGS.has(t)) err(`neznámý štítek „${t}“`)
  if (!['ano', 'ne', 'neověřeno'].includes(s.family_bed)) err('family_bed musí být ano / ne / neověřeno')
  const urls = [s.website, s.source_url, s.price?.source_url].filter(Boolean)
  if (urls.some((u) => FORBIDDEN_URL.test(u))) err('Booking ani affiliate odkazy nepoužíváme')
  const bigUnit = s.unit_max_persons >= MIN_PERSONS
  const familyBed = s.family_bed === 'ano' && s.family_bed_cm >= MIN_BED_CM
  if (!bigUnit && !familyBed) err(`nesplňuje kritérium (jednotka pro ${MIN_PERSONS}+ osob, nebo rodinná postel ≥ ${MIN_BED_CM} cm)`)
  if (s.unit_max_persons != null && s.unit_max_persons < 5) err('jednotka pro méně než 5 osob')
  if (s.catalog_venue && !venueBySlug.has(s.catalog_venue)) err(`catalog_venue „${s.catalog_venue}“ není v katalogu`)
  if (s.price && (!s.price.text || !s.price.as_of)) err('price potřebuje text a as_of')
  if ((now - new Date(s.verified_at)) / 864e5 > 365) warn.push(`${id}: ověřeno před víc než rokem (${s.verified_at})`)
}

if (errors.length) {
  console.error(`build-stays: ${errors.length} chyb\n  ` + errors.join('\n  '))
  process.exit(1)
}

const out = stays.map((s) => {
  const tags = new Set(s.tags || [])
  if (s.catalog_venue) tags.add('v_arealu')
  if (s.family_bed === 'ano' && s.family_bed_cm >= MIN_BED_CM) tags.add('rodinna_postel')
  const near = venues
    .filter((v) => v.lat != null && v.lng != null && v.slug !== s.catalog_venue)
    .map((v) => ({ slug: v.slug, km: Math.round(km(s, v) * 10) / 10 }))
    .filter((n) => n.km <= STAY_RADIUS_KM)
    .sort((a, b) => a.km - b.km)
  const near_venues = [...(s.catalog_venue ? [{ slug: s.catalog_venue, km: 0 }] : []), ...near].slice(0, MAX_NEAR)
  return {
    ...s,
    unit_max_persons: s.unit_max_persons ?? null,
    kids_max: s.unit_max_persons ? s.unit_max_persons - 2 : null,
    tags: [...tags],
    near_venues,
  }
}).sort((a, b) => KRAJE.indexOf(a.kraj) - KRAJE.indexOf(b.kraj) || a.name.localeCompare(b.name, 'cs'))

await writeFile(OUT, JSON.stringify(out, null, 2) + '\n')
for (const w of warn) console.warn(`build-stays: ${w}`)
const empty = out.filter((s) => !s.near_venues.length).map((s) => s.slug)
console.log(`build-stays: ${out.length} ubytování → src/data/stays.json${empty.length ? ` (bez našich míst do ${STAY_RADIUS_KM} km: ${empty.join(', ')})` : ''}`)
