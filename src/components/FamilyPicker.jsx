import { KIDS_CHOICES, kidsChoiceOf, pluralKids } from '../lib/constants'

const countLabel = (n) => (n === 1 ? '1 místo' : n >= 2 && n <= 4 ? `${n} místa` : `${n} míst`)
// Hlavní volba úvodu „Kolik vás pojede?“: dlaždice jako odznak (velké číslo dětí, „děti / + 2 dospělí“)
// a počet míst.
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
            <span className="family-lock" aria-hidden="true">
              <span className="family-n">{n === 6 ? '6+' : n}</span>
              <span className="family-kids"><span>{n >= 5 ? 'dětí' : 'děti'}</span><span>+ 2 dospělí</span></span>
            </span>
            <span className="family-count">{countLabel(counts[n])}</span>
          </button>
        )
      })}
    </div>
  )
}
