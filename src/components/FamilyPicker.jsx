import { KIDS_CHOICES, kidsChoiceOf, pluralKids } from '../lib/constants'
import { familySvg } from '../lib/figures'

const countLabel = (n) => (n === 1 ? '1 místo' : n >= 2 && n <= 4 ? `${n} místa` : `${n} míst`)
// Postavičky se nemění, spočítáme je jednou: děti + 2 dospělí, „6 a víc“ s tečkami
const FIGS = Object.fromEntries(KIDS_CHOICES.map((n) => [n, familySvg({ kids: n, more: n === 6, accent: true })]))

// Hlavní volba úvodu „Kolik vás pojede?“: dlaždice s nakreslenou rodinou a počtem míst.
// value = počet dětí z URL (?deti=N), counts = počet míst pro každou volbu při ostatních filtrech.
// Klik na vybranou dlaždici výběr zruší.
export default function FamilyPicker({ value, counts, onChange }) {
  const current = kidsChoiceOf(value)
  return (
    <div className="family-picker" role="radiogroup" aria-labelledby="lbl-deti">
      {KIDS_CHOICES.map((n) => {
        const on = current === n
        const kids = n === 6 ? '6 a víc dětí' : pluralKids(n)
        return (
          <button key={n} type="button" role="radio" aria-checked={on}
            aria-label={`${kids} a 2 dospělí, ${countLabel(counts[n])}`}
            className={`family-tile${on ? ' is-on' : ''}`} onClick={() => onChange(on ? null : n)}>
            <span className="family-fig" dangerouslySetInnerHTML={{ __html: FIGS[n] }} />
            <span className="family-kids">{kids}</span>
            <span className="family-count">{countLabel(counts[n])}</span>
          </button>
        )
      })}
    </div>
  )
}
