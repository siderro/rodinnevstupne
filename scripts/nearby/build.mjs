// „Co je poblíž“, krok 2: pro každé místo z venues.json vybere nejvýš 3 tipy v okolí
// (přednostně pěšky do 2 km, výrazná místa i autem do 10 km), jen s popisem → public/nearby/<slug>.json.
// Vstup: nejnovější scripts/nearby/cache/osm-<datum>.json (fetch.mjs), Wikidata (cache wd.json),
// popisy od agentů scripts/nearby/descriptions.json a ruční úpravy scripts/nearby/overrides.json.
// Vedle toho zapíše scripts/nearby/describe-input.json = tipy, kterým chybí popis.
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const DIR = path.join(root, 'scripts', 'nearby')
const CACHE = path.join(DIR, 'cache')
const OUT = path.join(root, 'public', 'nearby')
const UA = 'rodinnevstupne.cz-bot (+https://rodinnevstupne.cz; tipy@rodinnevstupne.cz)'

const WALK_KM = 2.5 // pěšky s dětmi, po skutečné pěší trase (routing.openstreetmap.de)
const DRIVE_KM = 10
const MAX_TIPS = 3 // víc ne: má to být doporučení, ne výpis z databáze
const POOL = 5 // kolik kandidátů posílat agentům na popis (vyberou se jen ti s popisem)

// Priorita typu: výhled a zážitek první. Hřiště, piknik, stromy, studánky a holé vrcholy
// se klasifikují, ale jako tip se neukazují.
const PRIO = {
  rozhledna: 10, obora: 9, vodopad: 9, zricenina: 9, zviratka: 8, jeskyne: 8, vyhlidka: 8, technicka: 8,
  stezka: 7, koupani: 6, zvonice: 6, hrad: 5, skala: 5, // hrad a zámek většinou stojí vstupné
}
const DRIVE_TYPES = new Set(['rozhledna', 'obora', 'vodopad', 'zricenina', 'jeskyne', 'vyhlidka', 'technicka', 'zviratka', 'hrad'])
const GENERIC_NAME = { hriste: 'Dětské hřiště', piknik: 'Místo na piknik' }

const readJson = async (f, fallback) => { try { return JSON.parse(await readFile(f, 'utf8')) } catch { return fallback } }

function classify(t, group) {
  if (group === 'stezky') return 'stezka'
  if (t.access === 'private' || t.access === 'no' || t.access === 'customers') return null
  if (t.man_made === 'tower' && /observation/.test(t['tower:type'] || '')) return 'rozhledna'
  if (t['tower:type'] === 'bell_tower' || t.man_made === 'campanile') return 'zvonice'
  if (t.tourism === 'viewpoint') return 'vyhlidka'
  if (t.historic === 'castle') return t.ruins === 'yes' || /ruin/.test(t.castle_type || '') ? 'zricenina' : 'hrad'
  if (t.historic === 'ruins') return 'zricenina'
  if (/mill/.test(t.man_made || '') || t.man_made === 'adit' || /mill|mine|technical/.test(t.historic || '')) return 'technicka'
  if (t.natural === 'waterfall') return 'vodopad'
  if (t.natural === 'cave_entrance') return 'jeskyne'
  if (t.natural === 'peak') return 'vrchol'
  if (t.natural === 'rock') return 'skala'
  if (t.natural === 'spring') return 'studanka'
  if (t.natural === 'tree') return 'strom'
  // výběhy (zoo=enclosure) bývají uvnitř placených zoo, ty nebereme
  if (group === 'zvirata') return t.zoo === 'enclosure' ? null : t.zoo === 'petting_zoo' || t.zoo === 'wildlife_park' ? 'zviratka' : 'obora'
  if (t.leisure === 'playground') return t.playground === 'indoor' || t.indoor === 'yes' || t.fee === 'yes' ? null : 'hriste'
  if (t.tourism === 'picnic_site' || t.leisure === 'firepit') return 'piknik'
  if (t.leisure === 'swimming_area') return 'koupani'
  return null
}

// Projde jen „opravdové“ tipy: bez bezejmenných kopců, úřadů v zámcích, tabulí apod.
function keep(c) {
  const t = c.tags
  if (!c.type) return false
  if (t.tourism === 'information' || t.highway || t.amenity || t.shop || t.public_transport) return c.type === 'piknik'
  if (!c.name && !GENERIC_NAME[c.type]) return false
  if (['vrchol', 'skala', 'strom', 'studanka'].includes(c.type) && !t.wikidata) return false
  if (c.type === 'technicka' && /mine|adit/.test(`${t.historic} ${t.man_made}`) && !t.wikidata) return false
  if (c.type === 'zviratka' && !c.name) return false
  if (c.name && /^(Úřad|Obecní úřad|Městský úřad|Úřad městské)/i.test(c.name)) return false
  if (c.name && /^(bezejmenn|nepojmenovan)/i.test(c.name)) return false
  return true
}

const rad = (d) => (d * Math.PI) / 180
function km(aLat, aLng, bLat, bLng) {
  const x = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(x))
}
const distTo = (v, c) => c.line?.length
  ? Math.min(...c.line.map(([la, ln]) => km(v.lat, v.lng, la, ln)))
  : km(v.lat, v.lng, c.lat, c.lng)

const STOP = new Set(['hrad', 'zamek', 'zricenina', 'muzeum', 'zoo', 'rozhledna', 'vyhlidka', 'park', 'v', 've', 'na', 'u', 'pod', 'nad', 'a', 'pri', 'do', 'mestske', 'mestsky', 'narodni', 'statni', 'zoologicka', 'zahrada', 'koupaliste', 'aquapark', 'galerie', 'centrum', 'pamatnik', 'kostel', 'svateho', 'sv', 'stezka', 'naucna'])
const words = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w))
const normName = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
// Tip je samo místo (nebo jeho část), když všechna jeho podstatná slova jsou v názvu místa
function sameAs(tipName, venueName) {
  const tw = words(tipName)
  if (!tw.length) return false
  const vw = new Set(words(venueName))
  return tw.every((w) => vw.has(w) || [...vw].some((x) => x.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5)))))
}

// Pěší trasa 3 km/h s dětmi, zaokrouhleno na 5 min
const walkMin = (routeKm) => Math.max(5, Math.round((routeKm / 3) * 60 / 5) * 5)

// Bod tipu nejbližší místu (u naučné stezky nejbližší bod trasy, jinak tip sám)
const nearestPt = (v, c) => c.line?.length
  ? c.line.reduce((best, p) => (km(v.lat, v.lng, p[0], p[1]) < km(v.lat, v.lng, best[0], best[1]) ? p : best))
  : [c.lat, c.lng]

// Skutečná pěší vzdálenost z FOSSGIS OSRM (podmínky: max. 1 dotaz/s, jedno spojení, UA s kontaktem),
// výsledky v cache, takže další běhy se ptají jen na nové dvojice
const ROUTES_FILE = path.join(CACHE, 'routes.json')
const routes = await readJson(ROUTES_FILE, {})
let routeCalls = 0
async function walkKm(v, pt) {
  const key = `${v.lng.toFixed(5)},${v.lat.toFixed(5)};${pt[1].toFixed(5)},${pt[0].toFixed(5)}`
  if (key in routes) return routes[key]
  await new Promise((r) => setTimeout(r, 1100))
  routeCalls++
  let res = null
  try {
    const r = await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${key}?overview=false`, { headers: { 'User-Agent': UA, Referer: 'https://rodinnevstupne.cz/' }, signal: AbortSignal.timeout(20000) })
    const j = r.ok ? await r.json() : null
    if (j?.code === 'Ok' && j.routes?.[0]) res = Math.round(j.routes[0].distance) / 1000
  } catch { /* bez trasy: zůstane vzdušná vzdálenost */ }
  routes[key] = res
  if (routeCalls % 50 === 0) { await writeFile(ROUTES_FILE, JSON.stringify(routes)); console.log(`  pěší trasy: ${routeCalls} dotazů`) }
  return res
}

// Nejlepší kandidáti, od každého typu jen jeden a bez stejných názvů
function pick(cands, limit) {
  const res = []
  for (const c of cands.slice().sort((x, y) => y.score - x.score)) {
    if (res.length >= limit) break
    if (res.some((r) => r.type === c.type || normName(r.name) === normName(c.name))) continue
    res.push(c)
  }
  return res
}

async function wikidata(qids) {
  const file = path.join(CACHE, 'wd.json')
  const cache = await readJson(file, {})
  const missing = [...new Set(qids)].filter((q) => !(q in cache))
  for (let i = 0; i < missing.length; i += 150) {
    const batch = missing.slice(i, i + 150)
    const q = `SELECT ?item ?label ?desc ?wp WHERE {
  VALUES ?item { ${batch.map((x) => `wd:${x}`).join(' ')} }
  OPTIONAL { ?item rdfs:label ?label FILTER(lang(?label) = "cs") }
  OPTIONAL { ?item schema:description ?desc FILTER(lang(?desc) = "cs") }
  OPTIONAL { ?wp schema:about ?item; schema:isPartOf <https://cs.wikipedia.org/> }
}`
    const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' } })
    if (!r.ok) { console.warn(`Wikidata: HTTP ${r.status}, dávka přeskočena`); continue }
    const rows = (await r.json()).results.bindings
    for (const x of batch) cache[x] = null
    for (const b of rows) {
      const id = b.item.value.split('/').pop()
      cache[id] = { label: b.label?.value || null, desc: b.desc?.value || null, wp: b.wp?.value || null }
    }
    await new Promise((res) => setTimeout(res, 1000))
  }
  await writeFile(file, JSON.stringify(cache))
  return cache
}

// --- hlavní běh ---
// Nejnovější celý výřez + doplňky téhož dne (fetch.mjs --only=…), duplicity podle id
const files = (await readdir(CACHE)).filter((f) => /^osm-\d{4}-\d{2}-\d{2}(-[a-z-]+)?\.json$/.test(f)).sort()
if (!files.length) { console.error('Chybí cache, spusťte nejdřív node scripts/nearby/fetch.mjs'); process.exit(1) }
const day = files.filter((f) => /^osm-\d{4}-\d{2}-\d{2}\.json$/.test(f)).at(-1)?.slice(4, 14) || files.at(-1).slice(4, 14)
const byId = new Map()
for (const f of files.filter((x) => x.slice(4, 14) === day)) for (const c of JSON.parse(await readFile(path.join(CACHE, f), 'utf8'))) byId.set(c.id, c)
const raw = [...byId.values()]
const venues = JSON.parse(await readFile(path.join(root, 'src', 'data', 'venues.json'), 'utf8')).filter((v) => v.slug && v.lat != null)
const descriptions = await readJson(path.join(DIR, 'descriptions.json'), {})
const overrides = await readJson(path.join(DIR, 'overrides.json'), { hide: [], venues: {} })

const cands = []
for (const c of raw) {
  c.type = classify(c.tags, c.group)
  if (!keep(c)) continue
  if (overrides.hide?.includes(c.id) || descriptions[c.id]?.skip) continue
  cands.push(c)
}
console.log(`Kandidátů po filtru: ${cands.length} z ${raw.length} (OSM ${day})`)

// Hrubá mřížka 0,1° kvůli rychlosti (412 míst × desítky tisíc kandidátů)
const grid = new Map()
for (const c of cands) {
  const pts = c.line?.length ? c.line : [[c.lat, c.lng]]
  const cells = new Set(pts.map(([la, ln]) => `${Math.floor(la * 10)},${Math.floor(ln * 10)}`))
  for (const k of cells) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c) }
}
function around(v) {
  const res = new Set()
  const la = Math.floor(v.lat * 10); const ln = Math.floor(v.lng * 10)
  for (let i = -1; i <= 1; i++) for (let j = -2; j <= 2; j++) for (const c of grid.get(`${la + i},${ln + j}`) || []) res.add(c)
  return [...res]
}

const described = (c) => descriptions[c.id]?.name === c.name && descriptions[c.id]?.text
const result = {}
for (const v of venues) {
  const hide = new Set(overrides.venues?.[v.slug]?.hide || [])
  const others = venues.filter((o) => o !== v && km(v.lat, v.lng, o.lat, o.lng) < DRIVE_KM + 1)
  const near = []
  for (const c of around(v)) {
    if (hide.has(c.id) || !PRIO[c.type] || !c.name) continue
    const d = distTo(v, c)
    if (d > DRIVE_KM || d < 0.12) continue // daleko, nebo přímo v areálu místa
    if (d < 3 && sameAs(c.name, v.name)) continue
    // tip, který je sám v katalogu, nedoporučujeme dvakrát
    if (others.some((o) => km(o.lat, o.lng, c.lat, c.lng) < 0.4 && sameAs(c.name, o.name))) continue
    // Pěšky rozhoduje skutečná trasa (ptáme se jen u tipů s popisem, které vzdušně do 2,5 km jsou)
    const pt = nearestPt(v, c)
    const route = d <= WALK_KM && described(c) ? await walkKm(v, pt) : null
    const foot = route != null ? route <= WALK_KM : false
    if (!foot && !(DRIVE_TYPES.has(c.type) && c.tags.wikidata)) continue
    // pěšky má přednost; autem jen výrazná místa s wikidata
    const score = PRIO[c.type] + (c.tags.wikidata ? 2 : 0) - (foot ? route * 1.5 : 3 + d * 0.4)
    near.push({ ...c, d, foot, route, pt, score })
  }
  const pool = pick(near, POOL)
  // vybrat podle skóre, ukázat od nejbližšího
  const tips = pick(near.filter(described), MAX_TIPS).sort((a, b) => (a.foot ? a.route : a.d) - (b.foot ? b.route : b.d))
  result[v.slug] = { v, pool, tips }
}

const tipOut = (c) => {
  const desc = descriptions[c.id]
  return {
    id: c.id, type: c.type, name: desc.rename || c.name, desc: desc.text,
    // pěšky = délka pěší trasy, autem = vzdušně
    km: Math.round((c.foot ? c.route : c.d) * 10) / 10, foot: c.foot, ...(c.foot ? { min: walkMin(c.route) } : {}),
    lat: +c.pt[0].toFixed(5), lng: +c.pt[1].toFixed(5),
  }
}

await writeFile(ROUTES_FILE, JSON.stringify(routes))
console.log(`Pěší trasy: ${routeCalls} nových dotazů, v cache ${Object.keys(routes).length}`)
await rm(OUT, { recursive: true, force: true })
await mkdir(OUT, { recursive: true })
const wd = await wikidata(Object.values(result).flatMap((r) => r.pool).map((c) => c.tags.wikidata).filter((q) => /^Q\d+$/.test(q || '')))
const toDescribe = new Map()
const stats = { n3: 0, n12: 0, none: 0, foot: 0, car: 0, types: {} }
for (const [slug, { v, pool, tips }] of Object.entries(result)) {
  if (tips.length) await writeFile(path.join(OUT, `${slug}.json`), JSON.stringify({ slug, tips: tips.map(tipOut) }))
  if (tips.length >= 3) stats.n3++; else if (tips.length) stats.n12++; else stats.none++
  for (const c of tips) { stats.types[c.type] = (stats.types[c.type] || 0) + 1; stats[c.foot ? 'foot' : 'car']++ }
  for (const c of pool) {
    if (descriptions[c.id]?.name === c.name || toDescribe.has(c.id)) continue
    const w = wd[c.tags.wikidata] || null
    const tags = Object.fromEntries(Object.entries(c.tags).filter(([k]) => !/^(source|note:|check_date|ref|survey|fixme|created_by|wikimedia_commons|image|mapillary)/.test(k)))
    toDescribe.set(c.id, { id: c.id, name: c.name, type: c.type, near: `${v.name}, ${v.city || ''}`.trim(), km: Math.round(c.d * 10) / 10, lat: +c.lat.toFixed(5), lng: +c.lng.toFixed(5), tags, wd_label: w?.label || null, wd_desc: w?.desc || null, wp: w?.wp || null })
  }
}
await writeFile(path.join(DIR, 'describe-input.json'), JSON.stringify([...toDescribe.values()], null, 1))

console.log(`Míst: ${Object.keys(result).length} · 3 tipy: ${stats.n3} · 1–2 tipy: ${stats.n12} · bez tipu: ${stats.none} · pěšky ${stats.foot}, autem ${stats.car}`)
console.log('Typy:', Object.entries(stats.types).sort((a, b) => b[1] - a[1]).map(([k, x]) => `${k} ${x}`).join(', '))
console.log(`Kandidátů bez popisu: ${toDescribe.size} → scripts/nearby/describe-input.json`)
