import { tierOf, tierLabel } from '../lib/constants'
import { tierSvg } from '../lib/figures'

// Ikona: postavičky dětí a dospělých jako v logu (src/lib/figures.js)
export function TierIcon({ tier }) {
  return <span className="tier-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: tierSvg(tier) }} />
}

// Odznak úrovně: postavičky + vstupenka zápisem „4 děti + 2 dospělí“, „neomezeně dětí + 2 dospělí“, „děti zdarma“.
// Názvy úrovní (Čtyřlístek…) na webu nepoužíváme, lidé je četli jako komiks.
// condition = podmíněná úroveň (např. „s Rodinným pasem“); icon = false na kartách ve výpisu (jen text).
export default function TierBadge({ venue, condition = null, icon = true }) {
  const t = tierOf(venue)
  if (!t) return null
  return (
    <span className={`tier tier--${t.key}${condition ? ' tier--conditional' : ''}`}>
      {icon && <TierIcon tier={t.key} />}
      <span>{condition || tierLabel(venue)}</span>
    </span>
  )
}
