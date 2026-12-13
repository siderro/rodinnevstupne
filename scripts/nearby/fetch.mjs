// „Co je poblíž“, krok 1: stáhne z OpenStreetMap (Overpass) kandidáty na tipy v celé ČR
// → scripts/nearby/cache/osm-<datum>.json. Výběr pro jednotlivá místa dělá build.mjs.
// Použití: node scripts/nearby/fetch.mjs [YYYY-MM-DD]
// Data z Mapy.com API ukládat nesmíme (podmínky 4.6.2), proto OSM (ODbL) a Wikidata (CC0).
import { writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const DATE = process.argv.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a)) || new Date().toISOString().slice(0, 10)
const UA = 'rodinnevstupne.cz-bot (+https://rodinnevstupne.cz; tipy@rodinnevstupne.cz)'
const CACHE = path.join(root, 'scripts', 'nearby', 'cache')

// Skupiny dotazů (každá zvlášť, Overpass bývá přetížený)
const PARTS = {
  vyhled: 'nwr["tourism"="viewpoint"](area.cz); nwr["man_made"="tower"]["tower:type"~"observation|bell_tower"](area.cz); nwr["man_made"="campanile"](area.cz);',
  historie: 'nwr["historic"~"^(castle|ruins|mine|mine_shaft|technical_monument|watermill|windmill)$"]["name"](area.cz); nwr["man_made"~"^(windmill|watermill|adit)$"]["name"](area.cz);',
  priroda: 'nwr["natural"~"^(waterfall|cave_entrance|peak|rock|stone)$"]["name"](area.cz); nwr["natural"~"^(spring|tree)$"]["name"]["wikidata"](area.cz);',
  zvirata: 'wr["name"~"^Obora"]["landuse"](area.cz); wr["name"~"^Obora"]["leisure"](area.cz); wr["name"~"^Obora"]["boundary"](area.cz); nwr["zoo"~"^(petting_zoo|wildlife_park|enclosure)$"](area.cz);',
  stezky: 'relation["route"~"^(hiking|foot)$"]["name"~"[Nn]aučná"](area.cz);',
  rodina: 'nwr["leisure"="playground"](area.cz); nwr["tourism"="picnic_site"](area.cz); nwr["leisure"="firepit"](area.cz); nwr["leisure"="swimming_area"]["name"](area.cz);',
}
// Naučné stezky jsou čáry: střed nestačí, bereme geometrii (out geom, bez „tags“, to by ji vypnulo) a z ní každý ~5. bod
const query = (key) => `[out:json][timeout:600];\narea["ISO3166-1"="CZ"][admin_level=2]->.cz;\n(${PARTS[key]});\nout ${key === 'stezky' ? 'geom' : 'center tags'};`

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function fetchRetry(label, fn, tries = 5) {
  for (let i = 1; i <= tries; i++) {
    try { return await fn() } catch (err) { console.warn(`${label}: pokus ${i}/${tries} selhal (${err.message})`); await sleep(20000 * i) }
  }
  return null
}

const EPS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
async function overpass(key) {
  return fetchRetry(`Overpass ${key}`, async () => {
    for (const ep of EPS) {
      try {
        const r = await fetch(ep, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query(key)), signal: AbortSignal.timeout(660000) })
        if (r.ok) {
          const j = await r.json()
          if (j.remark && /error|timed out|memory/i.test(j.remark)) { console.warn(`  ${ep}: ${j.remark}`); continue }
          if (!j.elements?.length) { console.warn(`  ${ep}: prázdná odpověď${j.remark ? ` (${j.remark})` : ''}`); continue }
          return j.elements
        }
        console.warn(`  ${ep}: HTTP ${r.status}`)
      } catch (err) { console.warn(`  ${ep}: ${err.message}`) }
    }
    throw new Error('všechny servery selhaly')
  })
}

function toCandidate(e, group) {
  const t = e.tags || {}
  const c = { id: `${e.type[0]}${e.id}`, group, name: t.name || null, tags: t, lat: e.lat ?? e.center?.lat ?? null, lng: e.lon ?? e.center?.lon ?? null }
  if (e.type === 'relation' && e.members) {
    const pts = []
    for (const m of e.members) (m.geometry || []).forEach((g, i) => { if (i % 5 === 0) pts.push([+g.lat.toFixed(5), +g.lon.toFixed(5)]) })
    c.line = pts
    if (c.lat == null && pts.length) [c.lat, c.lng] = pts[Math.floor(pts.length / 2)]
  }
  return c
}

await mkdir(CACHE, { recursive: true })
const out = []
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',')
for (const key of Object.keys(PARTS)) {
  if (only && !only.includes(key)) continue
  const els = await overpass(key)
  if (!els) { console.error(`Overpass ${key}: SELHALO, končím (cache se nepřepíše)`); process.exit(1) }
  const cands = els.map((e) => toCandidate(e, key)).filter((c) => c.lat != null)
  console.log(`${key}: ${cands.length}`)
  out.push(...cands)
  await sleep(10000)
}
const file = path.join(CACHE, `osm-${DATE}${only ? '-' + only.join('-') : ''}.json`)
await writeFile(file, JSON.stringify(out))
console.log(`Uloženo ${out.length} kandidátů → ${path.relative(root, file)}`)
