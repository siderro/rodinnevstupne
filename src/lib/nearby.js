// „Kam ještě zajít“: nejvýš 3 tipy v okolí místa z public/nearby/<slug>.json (generuje `npm run nearby`).
// Data nejsou v hlavním balíku. Prerender (postbuild.mjs) je předá do render() a vloží do HTML
// jako <script id="nearby-data">, aby hydratace seděla; při přechodu v SPA se soubor stáhne.
import { useEffect, useState } from 'react'

let ssrData = null
export function setSsrNearby(d) { ssrData = d }

function inline(slug) {
  if (ssrData) return ssrData.slug === slug ? ssrData : null
  if (typeof document === 'undefined') return null
  const el = document.getElementById('nearby-data')
  if (!el) return null
  try { const d = JSON.parse(el.textContent); return d.slug === slug ? d : null } catch { return null }
}

const cache = new Map()
export function useNearby(slug) {
  const [state, setState] = useState(() => ({ slug, data: cache.get(slug) ?? inline(slug) }))
  useEffect(() => {
    if (state.slug === slug && state.data) return
    if (cache.has(slug)) { setState({ slug, data: cache.get(slug) }); return }
    let alive = true
    fetch(`${import.meta.env.BASE_URL}nearby/${slug}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => { cache.set(slug, d); if (alive) setState({ slug, data: d }) })
    return () => { alive = false }
  }, [slug])
  return state.slug === slug ? state.data : null
}

export const TIP_TYPES = {
  rozhledna: 'Rozhledna', vyhlidka: 'Vyhlídka', zricenina: 'Zřícenina', hrad: 'Hrad, zámek',
  zvonice: 'Zvonice', technicka: 'Technická památka', vodopad: 'Vodopád', jeskyne: 'Jeskyně',
  vrchol: 'Vrchol', skala: 'Skála', studanka: 'Studánka', strom: 'Památný strom',
  obora: 'Obora', zviratka: 'Zvířátka', stezka: 'Naučná stezka', koupani: 'Koupání',
  hriste: 'Hřiště', piknik: 'Piknik',
}

// „350 m“, „1,2 km“, „12 km“
export function formatKm(km) {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`
  return `${(km < 10 ? Math.round(km * 10) / 10 : Math.round(km)).toLocaleString('cs-CZ')} km`
}
export function formatMin(min) {
  if (min < 60) return `asi ${min} min`
  const h = Math.floor(min / 60); const m = min % 60
  return `asi ${h} h${m ? ` ${m} min` : ''}`
}

// Odkaz rovnou na naplánovanou trasu v Mapy.com (pěšky turistická, jinak autem) z místa k tipu
export const mapyRoute = (from, to, foot) =>
  `https://mapy.com/fnc/v1/route?start=${from.lng},${from.lat}&end=${to.lng},${to.lat}&routeType=${foot ? 'foot_hiking' : 'car_fast'}`

const MAPY_KEY = import.meta.env.VITE_MAPY_API_KEY
export const hasMapyKey = Boolean(MAPY_KEY)

// Dohledá přesnou polohu tipu přes Mapy.com API (jen při kliknutí, výsledek se neukládá, podle podmínek API):
// nejbližší bod zájmu stejného jména do 1,5 km. Bod z OSM bývá o kus vedle (střed hradu, kus stezky).
async function resolveMapy(t) {
  const q = new URLSearchParams({
    query: t.name, lang: 'cs', limit: '5', type: 'poi',
    preferNear: `${t.lng},${t.lat}`, preferNearPrecision: '1500', apikey: MAPY_KEY,
  })
  const r = await fetch(`https://api.mapy.com/v1/geocode?${q}`, { signal: AbortSignal.timeout(2500) })
  if (!r.ok) return null
  const items = (await r.json()).items || []
  const near = (i) => Math.hypot(i.position.lat - t.lat, (i.position.lon - t.lng) * 0.65) * 111
  const hit = items.filter((i) => i.position && near(i) < 1.5).sort((a, b) => near(a) - near(b))[0]
  return hit ? { lat: hit.position.lat, lng: hit.position.lon } : null
}

// Klik na tip: okno se otevře hned (jinak by ho prohlížeč zablokoval) a adresa se doplní po dohledání
export function mapyOpen(e, venue, t) {
  if (!MAPY_KEY || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
  e.preventDefault()
  const w = window.open('', '_blank')
  if (w) w.opener = null
  const go = (url) => { if (w) w.location.href = url; else window.location.href = url }
  resolveMapy(t).catch(() => null).then((end) => go(mapyRoute(venue, end || t, t.foot)))
}
