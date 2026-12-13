import { tierOf, tierLabel, tierParts } from '../lib/constants'

// Odznak úrovně jako typografický zámek: velké číslo dětí, vedle „děti“ / „+ 2 dospělí“
// („∞“ pro neomezeně). Celý zápis „4 děti + 2 dospělí“ přečte i čtečka. Ikony postaviček
// jsme 8. 12. 2026 opustili (mockupy v mockups/ikony-deti*.html, zvolena varianta M).
// condition = podmíněná úroveň (např. „s Rodinným pasem“): jen text, čárkovaný obrys.
export default function TierBadge({ venue, condition = null }) {
  const t = tierOf(venue)
  if (!t) return null
  if (condition) return <span className={`tier tier--${t.key} tier--conditional`}>{condition}</span>
  const p = tierParts(venue)
  return (
    <span className={`tier tier--${t.key} tier-lock`} title={tierLabel(venue)}>
      <span className="tier-n" aria-hidden="true">{p.n}</span>
      <span className="tier-t" aria-hidden="true"><span>{p.kids}</span><span>{p.rest}</span></span>
      <span className="sr-only">{tierLabel(venue)}</span>
    </span>
  )
}
