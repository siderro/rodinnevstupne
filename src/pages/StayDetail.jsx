import { Link, useParams } from 'react-router-dom'
import { getStayBySlug, STAY_TYPE_LABEL, STAY_RADIUS_KM, staySleeps, stayTags } from '../lib/stays'
import { getVenueBySlug, getVenuesByKraj } from '../lib/venues'
import { formatDate, dataAge, krajFull, krajLocative } from '../lib/constants'
import { formatKm } from '../lib/nearby'
import { stayMeta, staysPath } from '../lib/seo'
import { useHead } from '../lib/useHead'
import { track } from '../lib/track'
import VenueCard from '../components/VenueCard'
import NearbyTips from '../components/NearbyTips'
import BetaBadge from '../components/BetaBadge'
import NotFound from './NotFound'

// Vzdálenost vzdušnou čarou pro náhradní seznam (když do 25 km nemáme žádné místo)
function km(a, b) {
  const rad = Math.PI / 180
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

export default function StayDetail() {
  const { slug } = useParams()
  const stay = getStayBySlug(slug)
  useHead(stay ? stayMeta(stay) : { title: 'Ubytování nenalezeno – Rodinné vstupné', noindex: true })
  if (!stay) return <NotFound />

  const age = dataAge(stay.verified_at)
  const sleeps = staySleeps(stay)
  const catalogVenue = stay.catalog_venue ? getVenueBySlug(stay.catalog_venue) : null
  const near = stay.near_venues.map((n) => ({ ...n, venue: getVenueBySlug(n.slug) })).filter((n) => n.venue)
  // Náhrada: 3 nejbližší místa v kraji, i když jsou dál než 25 km
  const fallback = near.length ? [] : getVenuesByKraj(stay.kraj)
    .filter((v) => v.lat != null && v.lng != null)
    .map((v) => ({ slug: v.slug, venue: v, km: Math.round(km(stay, v)) }))
    .sort((a, b) => a.km - b.km).slice(0, 3)
  const mapsUrl = `https://mapy.com/fnc/v1/route?end=${stay.lng},${stay.lat}`

  return (
    <article className="detail stay-detail">
      <nav className="crumbs" aria-label="Drobečková navigace">
        <Link to={staysPath()}>Ubytování</Link> <span aria-hidden="true">›</span> {krajFull(stay.kraj)}
      </nav>

      <header className="detail-hero">
        <div className="hero-id">
          <h1>{stay.name} <BetaBadge /></h1>
          <p className="meta">{STAY_TYPE_LABEL[stay.type] || 'Ubytování'} · {stay.city}, {krajFull(stay.kraj)}</p>
          <ul className="cond-chips" aria-label="Vlastnosti ubytování">
            {stayTags(stay).map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>

        <div className="hero-quote">
          <p className="hero-price">
            <span className="hero-price-label">Vejde se vás</span>
            <strong>{sleeps || 'neověřeno'}</strong>
            {stay.unit_max_persons_note && <span className="meta">{stay.unit_max_persons_note}</span>}
          </p>
          <p className="meta">{stay.price ? `Orientačně ${stay.price.text}` : 'Cena na dotaz u ubytování'}</p>
        </div>

        {stay.caveats?.length > 0 && (
          <div className="caveats">
            <h2 className="h-sm">Na co si dát pozor</h2>
            <ul>{stay.caveats.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        )}

        <p className={`hero-trust ${age === 'stale' ? 'is-stale' : ''}`}>
          {age === 'stale' && <strong>Ověřte před rezervací, údaj je starší než rok. </strong>}
          Ověřeno {formatDate(stay.verified_at)} na{' '}
          <a href={stay.source_url} target="_blank" rel="noreferrer">webu ubytování<span className="sr-only"> (otevře se v novém okně)</span> ↗</a>
          {stay.tip_credit && <> · Tip od: {stay.tip_credit}</>}
          {' · '}<Link to="/tip/?oprava=">Víte o změně? Napište nám</Link>
        </p>

        <div className="detail-actions">
          <a className="btn" href={stay.website} target="_blank" rel="noreferrer" onClick={() => track('stay-klik', stay.slug)}>Web a rezervace<span className="sr-only"> (otevře se v novém okně)</span> ↗</a>
          <a className="btn btn--ghost" href={mapsUrl} target="_blank" rel="noreferrer">Navigovat<span className="sr-only"> přes Mapy.com (nové okno)</span></a>
        </div>
      </header>

      <div className="detail-grid">
        <div className="detail-main">
          <section className="rule-box" aria-labelledby="spani-h">
            <h2 id="spani-h">Jak se tu spí</h2>
            <p>{stay.sleeping}</p>
            {stay.description && <p className="meta">{stay.description}</p>}
          </section>

          <section className="rule-box" aria-labelledby="deti-h">
            <h2 id="deti-h">Podmínky pro děti a cena</h2>
            {stay.kids_rules && <p>{stay.kids_rules}</p>}
            {stay.min_nights && <p>Minimálně {stay.min_nights} {stay.min_nights < 5 ? 'noci' : 'nocí'}.</p>}
            {stay.price
              ? <p><strong>Orientačně {stay.price.text}</strong> <span className="meta">(k {formatDate(stay.price.as_of)}, <a href={stay.price.source_url} target="_blank" rel="noreferrer">ceník ↗</a>)</span></p>
              : <p>Cenu web neuvádí, je na dotaz u ubytování.</p>}
            <p className="meta">Cena se mění podle termínu a délky pobytu. Před rezervací ji ověřte u provozovatele.</p>
          </section>

          <section className="stay-venues" aria-labelledby="vylety-h">
            <h2 id="vylety-h">Výlety v okolí s rodinným vstupným</h2>
            {near.length > 0
              ? <div className="grid">
                  {near.map((n) => (
                    <div key={n.slug} className="stay-venue">
                      <p className="meta stay-venue-km">{n.km === 0 ? 'přímo v areálu' : `${formatKm(n.km)} vzdušnou čarou`}</p>
                      <VenueCard venue={n.venue} />
                    </div>
                  ))}
                </div>
              : <>
                  <p>Do {STAY_RADIUS_KM} km zatím nemáme místo z katalogu. Víte o výletu s rodinným vstupným poblíž? <Link to="/tip/">Napište nám</Link>.</p>
                  {fallback.length > 0 && <>
                    <p className="meta">Nejbližší místa {krajLocative(stay.kraj)}:</p>
                    <div className="grid">
                      {fallback.map((n) => (
                        <div key={n.slug} className="stay-venue">
                          <p className="meta stay-venue-km">{n.km} km vzdušnou čarou</p>
                          <VenueCard venue={n.venue} />
                        </div>
                      ))}
                    </div>
                  </>}
                </>}
          </section>

          {catalogVenue && <NearbyTips venue={catalogVenue} />}
        </div>

        <aside className="detail-side">
          <section className="side-box">
            <h2 className="h-sm">Kde to je</h2>
            {stay.address && <p>{stay.address}</p>}
            <iframe className="mini-map" title={`Mapa: ${stay.name}`} loading="lazy" referrerPolicy="no-referrer"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${(stay.lng - 0.006).toFixed(4)},${(stay.lat - 0.0035).toFixed(4)},${(stay.lng + 0.006).toFixed(4)},${(stay.lat + 0.0035).toFixed(4)}&layer=mapnik&marker=${stay.lat},${stay.lng}`} />
            <a className="mini-map-link" href={`https://mapy.cz/zakladni?source=coor&id=${stay.lng}%2C${stay.lat}&x=${stay.lng}&y=${stay.lat}&z=16`} target="_blank" rel="noreferrer">Otevřít v Mapy.cz<span className="sr-only"> (nové okno)</span> ↗</a>
          </section>
          <section className="side-box side-box--support">
            <p>Sekce je ve zkušebním provozu. Žádné provize ani placená pořadí, rezervujete přímo u ubytování.</p>
            <Link to={staysPath()}>Další ubytování pro velké rodiny</Link>
          </section>
        </aside>
      </div>
    </article>
  )
}
