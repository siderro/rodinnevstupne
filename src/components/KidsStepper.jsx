import { useId } from 'react'
import { pluralKids, pluralAdults } from '../lib/constants'
import { trackDebounced } from '../lib/track'

// „Pojedete: − 5 dětí + · + 2 dospělí“ v hlavičce detailu. Mění ?deti=N, takže cena,
// kalkulačka i návrat na výsledky počítají se stejnou rodinou.
export default function KidsStepper({ kids, adults = 2, onChange, min = 1, max = 15 }) {
  const id = useId()
  // Událost „deti-N“: počet dětí, na kterém se uživatel zastaví (docs/kpi.md)
  const set = (n) => { onChange(n); trackDebounced(`deti-${Math.min(n, 8)}`) }
  return (
    <div className="kids-stepper" role="group" aria-labelledby={id}>
      <span id={id} className="kids-stepper-label">Pojedete</span>
      <span className="kids-stepper-row">
        <span className="kids-stepper-ctrl">
          <button type="button" aria-label="O dítě méně" disabled={kids <= min} onClick={() => set(kids - 1)}>−</button>
          <output>{pluralKids(kids)}</output>
          <button type="button" aria-label="O dítě víc" disabled={kids >= max} onClick={() => set(kids + 1)}>+</button>
        </span>
        <span className="kids-stepper-adults">+ {pluralAdults(adults)}</span>
      </span>
    </div>
  )
}
