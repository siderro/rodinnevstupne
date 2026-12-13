import { Link } from 'react-router-dom'
import { getVenueBySlug } from '../lib/venues'
import { formatDate } from '../lib/constants'
import { formatKm } from '../lib/nearby'
import { STAY_TYPE_LABEL, staySleeps, stayTags } from '../lib/stays'
import { stayPath } from '../lib/seo'

// Karta ubytování: kolik se vás vejde a jak se spí, štítky, orientační cena a nejbližší výlet z katalogu
export default function StayCard({ stay }) {
  const sleeps = staySleeps(stay)
  const first = stay.near_venues[0]
  const firstVenue = first && getVenueBySlug(first.slug)
  return (
    <article className="card stay-card">
      <div className="card-top">
        <span className="stay-sleeps">
          {stay.unit_max_persons
            ? <><strong>{stay.unit_max_persons}</strong> osob v jedné jednotce</>
            : <strong>Rodinná postel{stay.family_bed_cm ? ` ${stay.family_bed_cm} cm` : ''}</strong>}
        </span>
        <span className="card-cat">{STAY_TYPE_LABEL[stay.type] || 'Ubytování'}</span>
      </div>
      <h3 className="card-name">
        <Link to={stayPath(stay)} className="card-link">{stay.name}</Link>
      </h3>
      <p className="meta">{[stay.city, stay.kraj].join(' · ')}</p>
      {stay.kids_max != null && <p className="stay-kids">{sleeps}</p>}
      <ul className="cond-chips" aria-label="Vlastnosti ubytování">
        {stayTags(stay).filter((t) => !t.startsWith('Jednotka pro') && !t.startsWith('Rodinná postel')).slice(0, 3).map((t) => <li key={t}>{t}</li>)}
      </ul>
      <div className="card-price">
        {stay.price
          ? <span className="meta">orientačně {stay.price.text} · k {formatDate(stay.price.as_of)}</span>
          : <span className="meta">cena na dotaz u ubytování</span>}
      </div>
      {firstVenue && (
        <p className="card-verified">
          {first.km === 0 ? `V areálu: ${firstVenue.name}` : `${formatKm(first.km)} od: ${firstVenue.name}`}
        </p>
      )}
    </article>
  )
}
