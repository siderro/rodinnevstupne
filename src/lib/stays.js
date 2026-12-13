// Ubytování (beta): statická data ze src/data/stays.json (generuje `npm run data` → scripts/build-stays.mjs).
// Naše místa v okolí (near_venues) dopočítá generátor, tady se jen čtou.
import STAYS from '../data/stays.json'
import { pluralKids } from './constants'

// Beta: stránky mají noindex a do sitemapy nejdou. Přepnutí podle kap. 8 rešerše docs/research/ubytovani.md.
export const STAYS_BETA = true
export const STAYS_INDEX = false
export const STAY_RADIUS_KM = 25

export const STAY_TYPE_LABEL = {
  apartman: 'Apartmán', chalupa: 'Chalupa', penzion: 'Penzion', hotel: 'Hotel',
  kemp: 'Kemp', statek: 'Statek', fara: 'Fara',
}

export function getStays() { return STAYS }
export function getStayBySlug(slug) { return STAYS.find((s) => s.slug === slug) || null }

// Ubytování do 25 km od místa z katalogu, ubytování přímo v areálu první
export function staysNearVenue(slug, { limit = 2 } = {}) {
  return STAYS
    .map((s) => ({ stay: s, km: s.near_venues.find((n) => n.slug === slug)?.km }))
    .filter((x) => x.km != null)
    .sort((a, b) => (b.stay.catalog_venue === slug) - (a.stay.catalog_venue === slug) || a.km - b.km)
    .slice(0, limit)
}

// „až 6 dětí + 2 dospělí“ nebo „rodinná postel 280 cm“
export function staySleeps(s) {
  if (s.kids_max != null) return `až ${pluralKids(s.kids_max)} + 2 dospělí`
  if (s.family_bed === 'ano' && s.family_bed_cm) return `rodinná postel ${s.family_bed_cm} cm`
  return null
}

// Štítky na kartě (nejvýš 3), každý ověřitelný ze zdroje
export function stayTags(s) {
  const out = []
  if (s.tags.includes('rodinna_postel')) out.push(`Rodinná postel${s.family_bed_cm ? ` ${s.family_bed_cm} cm` : ''}`)
  if (s.unit_max_persons >= 6) out.push(`Jednotka pro ${s.unit_max_persons}`)
  if (s.tags.includes('v_arealu')) out.push('Ubytování v areálu')
  if (s.tags.includes('cely_dum')) out.push('Celý dům')
  if (s.tags.includes('kuchynka')) out.push('Kuchyňka')
  if (s.tags.includes('male_deti_zdarma')) out.push('Malé děti zdarma')
  if (s.tags.includes('postylka')) out.push('Postýlka')
  return out
}
