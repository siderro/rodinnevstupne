import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { calculate, krajLocative, formatPrice, pluralKids, pluralAdults, pluralAdultsAcc, MONTHS_LOC } from '../lib/constants'
import { track, trackOnce } from '../lib/track'

function Stepper({ label, value, min, max, onChange, unit }) {
  const id = useId()
  return (
    <div className="stepper">
      <span className="stepper-label" id={id}>{label}</span>
      <div className="stepper-ctrl" role="group" aria-labelledby={id}>
        <button type="button" aria-label={`Ubrat: ${label.toLowerCase()}`} disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}>−</button>
        <output className="num">{value}</output>
        <button type="button" aria-label={`Přidat: ${label.toLowerCase()}`} disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}>+</button>
      </div>
      <span className="sr-only">{unit(value)}</span>
    </div>
  )
}

// embedded = uvnitř Ceníku v detailu: bez vlastního nadpisu a rámečku karty
export default function Calculator({ venue, initialKids = 4, embedded = false }) {
  const [adults, setAdults] = useState(Math.min(2, venue.adults_in_family_ticket || 2))
  const [kids, setKids] = useState(initialKids)
  // Událost „kalkulacka“ jednou na stránku místa (VenueDetail dává komponentě key podle slugu)
  const tracked = useRef(false)
  const touched = () => { if (!tracked.current) { tracked.current = true; track('kalkulacka', venue.slug) } }
  // Událost „deti-N“: počet dětí, na kterém se uživatel zastaví (podklad pro rozhodnutí o 2 + 3, docs/kpi.md)
  const kidsTimer = useRef(null)
  const kidsSettled = (n) => {
    clearTimeout(kidsTimer.current)
    kidsTimer.current = setTimeout(() => trackOnce(`deti-${Math.min(n, 8)}`), 1500)
  }
  useEffect(() => () => clearTimeout(kidsTimer.current), [])
  // Měsíc až po načtení v prohlížeči: prerender (SSR) počítá s hlavní sezónou, ať se HTML neliší podle dne buildu
  const [month, setMonth] = useState(null)
  useEffect(() => { setMonth(new Date().getMonth() + 1) }, [])
  const r = calculate(venue, adults, kids, month)
  const fam = formatPrice(r.family)
  const ind = formatPrice(r.individual)
  // Rodinná platí, ale ceník ji nemá (typicky „děti zdarma“): ukážeme jen jeden řádek s cenou za vstupné
  const onlyIndividual = r.familyApplies && !fam

  return (
    <section className={`calc${embedded ? ' calc--embedded' : ''}`} aria-labelledby={embedded ? undefined : 'calc-h'} aria-label={embedded ? 'Kalkulačka vstupného' : undefined}>
      {!embedded && <h2 id="calc-h">Kolik zaplatíme my?</h2>}
      <div className="calc-inputs">
        <Stepper label="Dospělí" value={adults} min={1} max={6} onChange={(n) => { touched(); setAdults(n) }} unit={pluralAdults} />
        <Stepper label="Děti" value={kids} min={0} max={15} onChange={(n) => { touched(); kidsSettled(n); setKids(n) }} unit={pluralKids} />
      </div>

      <div className="calc-rows">
        {!onlyIndividual && <div className={`calc-row ${r.best === 'family' ? 'is-best' : ''}`}>
          <span>
            Rodinná vstupenka
            {r.offseason && <span className="meta"> (mimo sezónu)</span>}
            {r.extraKids > 0 && <span className="meta"> (+ {pluralKids(r.extraKids)} × {formatPrice(venue.extra_child_price)})</span>}
          </span>
          <span className="price">
            {r.familyApplies ? fam : 'neplatí'}
          </span>
        </div>}
        <div className={`calc-row ${onlyIndividual ? 'is-only' : r.best === 'individual' ? 'is-best' : ''}`}>
          <span>
            {onlyIndividual ? 'Vstupné pro vás' : 'Jednotlivé vstupenky'}
            {venue.price_adult != null && venue.price_child != null && (
              <span className="meta"> ({adults} × {formatPrice(venue.price_adult)} + {venue.paid_children != null ? Math.min(kids, venue.paid_children) : kids} × {formatPrice(venue.price_child)})</span>
            )}
          </span>
          <span className="price">{ind || 'cena není v ceníku'}</span>
        </div>
      </div>

      <p className="calc-result" aria-live="polite">
        {r.closed && <><strong>V {MONTHS_LOC[month - 1]} je zavřeno.</strong> </>}
        {r.reason && <>{r.reason} </>}
        {!r.familyApplies && venue.kraj && kids > (venue.max_children || 0) &&
          <><Link to={`/?kraj=${encodeURIComponent(venue.kraj)}&deti=${kids}`}>Místa {krajLocative(venue.kraj)}, kde rodinná vstupenka pokryje {pluralKids(kids)}</Link>. </>}
        {r.best === 'family' && r.saving != null && r.saving > 0 &&
          <>Pro {pluralAdultsAcc(adults)} a {pluralKids(kids)} vychází rodinná vstupenka o {formatPrice(r.saving)} lépe než jednotlivé.</>}
        {r.best === 'family' && r.saving == null && <>Pro vaši rodinu platí {r.extraKids > 0 ? 'rodinná vstupenka s doplatkem' : 'jedna rodinná vstupenka'}.</>}
        {r.best === 'individual' && r.familyApplies && r.family != null &&
          <>Pro {pluralAdultsAcc(adults)} a {pluralKids(kids)} vycházejí jednotlivé vstupenky lépe.</>}
      </p>
      <p className="meta">
        {venue.kids_free_under ? `Děti do ${venue.kids_free_under} let nepočítejte, mají vstup zdarma. ` : ''}
        {!r.comparable ? 'Jednotlivé vstupné v ceníku platí pro jiný rozsah prohlídky, proto ho s rodinným nesrovnáváme. ' : ''}
        Orientační výpočet z ceníku, nezahrnuje zlevněné vstupenky.
      </p>
    </section>
  )
}
