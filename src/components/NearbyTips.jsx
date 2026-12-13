import { Link } from 'react-router-dom'
import { useNearby, TIP_TYPES, formatKm, formatMin, mapyRoute, mapyOpen, hasMapyKey } from '../lib/nearby'
import { track } from '../lib/track'

// „Kam ještě zajít“: nejvýš 3 tipy v okolí (přednostně pěšky), každý s jednou větou a odkazem
// rovnou na naplánovanou trasu v Mapy.com (pěšky po skutečné cestě, jinak autem)
export default function NearbyTips({ venue }) {
  const data = useNearby(venue.slug)
  const tips = data?.tips || []
  if (!tips.length) return null

  return (
    <section className="rule-box okoli" aria-labelledby="okoli-h">
      <h2 id="okoli-h">Kam ještě zajít</h2>
      <ul className="okoli-list">
        {tips.map((t) => {
          const label = TIP_TYPES[t.type] || 'Tip'
          return (
            <li key={t.id} className="okoli-tip">
              <div>
                <a className="okoli-name" href={mapyRoute(venue, t, t.foot)} target="_blank" rel="noreferrer" onClick={(e) => { track('okoli-klik', venue.slug); mapyOpen(e, venue, t) }}>
                  {t.name}<span className="sr-only">: trasa {t.foot ? 'pěšky' : 'autem'} na Mapy.com (nové okno)</span> ↗
                </a>
                <p className="meta okoli-dist">
                  {label} · {t.foot ? `${formatKm(t.km)} pěšky, ${formatMin(t.min)}` : `${formatKm(t.km)} autem`}
                </p>
                <p className="okoli-desc">{t.desc}</p>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="meta okoli-foot">
        {hasMapyKey && <a className="okoli-mapy" href="https://mapy.com/" target="_blank" rel="noreferrer"><img src="https://api.mapy.com/img/api/logo.svg" alt="Search by Mapy.com" width="64" height="16" loading="lazy" /></a>}
        Tipy a pěší trasy: © přispěvatelé <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> (ODbL),{' '}
        <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">opravit mapu</a>.{' '}
        <Link to={`/tip/?oprava=${encodeURIComponent(venue.slug)}`}>Znáte lepší tip? Napište nám</Link>
      </p>
    </section>
  )
}
