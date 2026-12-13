// Postavičky rodiny stejným tvarem jako v logu: hlavička + „pilulka“, nejdřív děti, pak dospělí
// (jako zápis „4 děti + 2 dospělí“). Vrací SVG jako text, barva přes currentColor.
// Web postavičky od 8. 12. 2026 nepoužívá (odznak je typografický, TierBadge). Zůstávají jen pro logo
// a generátor brand/icons (scripts/gen-tier-icons.mjs).
// more = za dětmi tři tečky (vstupenka pro všechny děti), accent = jedno dítě korálově (jako v logu).

const H = 20
const r = (n) => +n.toFixed(1)
const kid = (x, fill = '') => `<g${fill}><circle cx="${r(x + 2.6)}" cy="9.4" r="2.6"/><rect x="${r(x)}" y="12.8" width="5.2" height="7.2" rx="2.6"/></g>`
const adult = (x) => `<g><circle cx="${r(x + 3.1)}" cy="3.2" r="3.1"/><rect x="${r(x)}" y="7.2" width="6.2" height="12.8" rx="3.1"/></g>`

export function familySvg({ kids, adults = 2, more = false, accent = false, className = '' }) {
  const parts = []
  let x = 0
  const hi = accent ? Math.floor((kids - 1) / 2) : -1
  for (let i = 0; i < kids; i++) {
    parts.push(kid(x, i === hi ? ' class="fig-accent"' : ''))
    x += 6.4
  }
  if (more) {
    for (let i = 0; i < 3; i++) parts.push(`<circle cx="${r(x + 1 + i * 2.6)}" cy="18.6" r="1"/>`)
    x += 8
  }
  x += 1.6
  for (let i = 0; i < adults; i++) {
    parts.push(adult(x))
    x += 7.4
  }
  const w = r(x - 1.2)
  const cls = className ? ` class="${className}"` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" fill="currentColor" aria-hidden="true"${cls}>${parts.join('')}</svg>`
}

// Ikony úrovní: 3 / 4 / 5 dětí, u neomezené vstupenky 3 děti a tečky
export const TIER_FIGURES = {
  three: { kids: 3 },
  base: { kids: 4 },
  silver: { kids: 5 },
  gold: { kids: 3, more: true },
}
export const tierSvg = (key) => (TIER_FIGURES[key] ? familySvg(TIER_FIGURES[key]) : '')
