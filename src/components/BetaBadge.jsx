import { STAYS_BETA } from '../lib/stays'

// Štítek „beta“ u sekce Ubytování (zmizí přepnutím STAYS_BETA v lib/stays.js)
export default function BetaBadge() {
  if (!STAYS_BETA) return null
  return <span className="beta-badge" title="Zkušební provoz">beta</span>
}
