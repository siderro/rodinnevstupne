import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getVenueBySlug } from '../lib/venues'
import TierBadge from '../components/TierBadge'
import Calculator from '../components/Calculator'
import ShareButton from '../components/ShareButton'
import NearbyTips from '../components/NearbyTips'
import StayNearby from '../components/StayNearby'
import KidsStepper from '../components/KidsStepper'
import {
  CATEGORY_LABEL, KRAJE, BUY_ME_A_COFFEE_URL, SITE_URL, formatPrice, formatDate, dataAge, familyTicketSummary, krajFull, monthRange, sourceDate,
  familyQuote, reopensIn, conditionChips, parseKids, pluralKids, QUOTE_KIDS,
  caveats,
} from '../lib/constants'
import { useMonth } from '../lib/useMonth'
import { venueMeta, krajPath, venuePath } from '../lib/seo'
import { useHead } from '../lib/useHead'
import { track } from '../lib/track'

export default function VenueDetail() {
  const { slug } = useParams()
  const venue = getVenueBySlug(slug)
  const month = useMonth()
  // ?deti=N z filtru „Kolik dětí jede?“ přepočítá odpověď i kalkulačku
  const [params, setParams] = useSearchParams()
  const kids = parseKids(params.get('deti')) || QUOTE_KIDS
  const setKids = (n) => setParams((p) => { const next = new URLSearchParams(p); next.set('deti', String(n)); return next }, { replace: true, preventScrollReset: true })
  useHead(venue ? venueMeta(venue) : { title: 'Místo nenalezeno – Rodinné vstupné', noindex: true })

  if (!venue) return (
    <div className="empty-state">
      <h1>Tohle místo už v katalogu není</h1>
      <p>Možná se změnila adresa, nebo jsme ho vyřadili, protože rodinná vstupenka už nepokryje 3 děti.</p>
      <Link className="btn" to="/">Všechny výlety</Link>
      <nav className="kraj-links" aria-label="Výlety podle krajů">
        <h2 className="h-sm">Výlety podle krajů</h2>
        <ul>{KRAJE.map((k) => <li key={k}><Link to={krajPath(k)}>{krajFull(k)}</Link></li>)}</ul>
      </nav>
    </div>
  )

  const age = dataAge(venue.verified_at)
  const q = familyQuote(venue, month, kids)
  const reopens = reopensIn(venue, month)
  const priceOrFree = (n) => (n === 0 ? 'zdarma' : formatPrice(n))
  // Vše zdarma (dospělí i děti): cenu ani kalkulačku nemá smysl rozepisovat
  const allFree = q.price === 0 && venue.price_adult === 0
  const adults = venue.adults_in_family_ticket || 2
  // Proč je cena taková: mimo sezónu, s doplatkem, nebo za jednotlivé vstupenky (rodinná nestačí či vyjde dráž)
  const priceNote = q.price == null || q.price === 0 ? null
    : q.best === 'individual'
      ? (q.familyApplies ? 'jednotlivé vstupenky vyjdou levněji než rodinná' : `za jednotlivé vstupenky, rodinná pokryje ${venue.max_children ? `jen ${pluralKids(Number(venue.max_children))}` : 'méně dětí'}`)
      : [q.offseason && 'rodinná mimo sezónu', q.extraKids > 0 && `rodinná s doplatkem za ${q.extraKids === 1 ? 'dítě' : 'děti'} navíc`].filter(Boolean).join(', ') || null
  const chips = conditionChips(venue).slice(1) // první štítek (počet dětí) říká řádek vstupenky
  const hasPriceTable = !allFree && [venue.price_family, venue.price_family_offseason, venue.extra_child_price, venue.price_adult, venue.price_child].some((x) => x != null)
  const hasPoint = venue.lat != null && venue.lng != null
  const mapsUrl = hasPoint
    ? `https://mapy.com/fnc/v1/route?end=${venue.lng},${venue.lat}`
    : venue.address ? `https://mapy.com/fnc/v1/search?query=${encodeURIComponent(venue.address)}` : null

  return (
    <article className="detail">
      <nav className="crumbs" aria-label="Drobečková navigace">
        <Link to="/">Všechny výlety</Link>
        {venue.kraj && <> <span aria-hidden="true">›</span> <Link to={krajPath(venue.kraj)}>{krajFull(venue.kraj)}</Link></>}
      </nav>

      {venue.sample && (
        <div className="notice notice--warn" role="status">
          <strong>Ukázka.</strong> Smyšlené místo pro náhled webu, ceny nejsou skutečné.
        </div>
      )}

      {venue.alert && (
        <div className="notice notice--warn" role="status">
          <strong>Upozornění:</strong> {venue.alert}
        </div>
      )}

      {/* Hlavička odpovídá v pořadí na otázky rodiny: co a kde, projdeme na jednu vstupenku,
          kolik zaplatíme my, jaký to má háček, je otevřeno a je údaj aktuální, a co dál */}
      <header className="detail-hero">
        <div className="hero-id">
          <h1>{venue.name}</h1>
          <p className="meta">
            {CATEGORY_LABEL[venue.category] || 'Místo'} · {[venue.city, venue.kraj && `${venue.kraj}${venue.kraj === 'Praha' || venue.kraj === 'Vysočina' ? '' : ' kraj'}`].filter(Boolean).join(', ')}
          </p>
          <p className="hero-ticket"><TierBadge venue={venue} /></p>
        </div>

        <div className="hero-quote" aria-live="polite">
          <KidsStepper kids={kids} adults={adults} onChange={setKids} />
          {q.price != null
            ? <p className="hero-price">
                <span className="hero-price-label">{q.price === 0 ? 'Vstup' : 'Zaplatíte'}</span>
                <strong>{priceOrFree(q.price)}</strong>
                {priceNote && <span className="meta">{priceNote}</span>}
              </p>
            : <p className="hero-price hero-price--none">Rodinné vstupné {familyTicketSummary(venue)}. Cenu najdete na webu místa.</p>}
        </div>

        {reopens && !venue.alert && <p className="hero-closed">Teď je zavřeno, otevírá v {reopens}.</p>}

        {caveats(venue).length > 0 && (
          <div className="caveats">
            <h2 className="h-sm">Na co si dát pozor</h2>
            <ul>
              {caveats(venue).map((c) => <li key={c.code}><strong>{c.label[0].toUpperCase() + c.label.slice(1)}.</strong> {c.text}</li>)}
            </ul>
          </div>
        )}

        <p className={`hero-trust ${age === 'stale' ? 'is-stale' : ''}`}>
          {age === 'stale' && <strong>Ověřte před návštěvou, údaj je starší než rok. </strong>}
          Ověřeno {formatDate(venue.verified_at) || 'neuvedeno'}
          {venue.source_url
            ? <> z <a href={venue.source_url} target="_blank" rel="noreferrer" onClick={() => track('cenik-klik', venue.slug)}>oficiálního ceníku<span className="sr-only"> (otevře se v novém okně)</span> ↗</a></>
            : ' (zdroj zatím chybí)'}
          {venue.source_date && <> (ceník z {sourceDate(venue.source_date)})</>}
          {' · '}<Link to={`/tip/?oprava=${encodeURIComponent(venue.slug)}`}>Nahlásit změnu</Link>
        </p>

        <div className="detail-actions">
          {mapsUrl && <a className="btn" href={mapsUrl} target="_blank" rel="noreferrer">Navigovat<span className="sr-only"> přes Mapy.com (nové okno)</span></a>}
          {venue.website && <a className="btn btn--ghost" href={venue.website} target="_blank" rel="noreferrer" onClick={() => track('web-klik', venue.slug)}>Web místa<span className="sr-only"> (otevře se v novém okně)</span> ↗</a>}
          <ShareButton url={`${SITE_URL}${venuePath(venue)}?utm_source=share`} title={venue.name}
            text={`${venue.name}: rodinné vstupné ${familyTicketSummary(venue)}`} />
        </div>
      </header>

      <div className="detail-grid">
        <div className="detail-main">
          {(hasPriceTable || chips.length > 0 || venue.family_ticket_desc || venue.notes || venue.tip_credit) && (
            <section className="rule-box" aria-labelledby="rule-h">
              <h2 id="rule-h">Ceník</h2>
              {chips.length > 0 && (
                <ul className="cond-chips" aria-label="Podmínky rodinné vstupenky">
                  {chips.map((c) => <li key={c}>{c}</li>)}
                </ul>
              )}

              {hasPriceTable && <table className="prices">
                <tbody>
                  {venue.price_family != null &&
                    <tr><th scope="row">Rodinná vstupenka{venue.price_family_offseason != null && venue.season_months && <span className="meta"> ({monthRange(venue.season_months)})</span>}{venue.paid_children != null && <span className="meta"> (platí {venue.paid_children === 1 ? '1 dítě' : `${venue.paid_children} děti`})</span>}</th><td className="price">{formatPrice(venue.price_family)}</td></tr>}
                  {venue.price_family_offseason != null && venue.season_months &&
                    <tr><th scope="row">Rodinná mimo sezónu</th><td className="price">{formatPrice(venue.price_family_offseason)}</td></tr>}
                  {venue.extra_child_price != null &&
                    <tr><th scope="row">Každé další dítě nad {venue.max_children}</th><td className="num">+ {formatPrice(venue.extra_child_price)}</td></tr>}
                  {venue.price_adult != null && <tr><th scope="row">Dospělý</th><td className="num">{priceOrFree(venue.price_adult)}</td></tr>}
                  {venue.price_child != null && <tr><th scope="row">Dítě{venue.kids_age_limit ? ` (do ${venue.kids_age_limit} let)` : ''}</th><td className="num">{priceOrFree(venue.price_child)}</td></tr>}
                </tbody>
              </table>}

              {!allFree && q.price != null && (
                <details className="rule-details">
                  <summary>Spočítat pro jiné složení rodiny</summary>
                  <Calculator key={`${venue.slug}-${kids}`} venue={venue} initialKids={kids} embedded />
                </details>
              )}

              {(venue.family_ticket_desc || venue.notes) && (
                // Bez tabulky cen (vše zdarma) jsou podrobnosti jediný obsah Ceníku, rovnou rozbalené
                <details className="rule-details" open={!hasPriceTable && !chips.length}>
                  <summary>Podrobnosti z ceníku</summary>
                  {venue.family_ticket_desc && <blockquote>{venue.family_ticket_desc}</blockquote>}
                  {venue.notes && <p className="meta">{venue.notes}</p>}
                </details>
              )}
              {venue.tip_credit && <p className="tip-credit">Tip od: {venue.tip_credit}. Děkujeme.</p>}
            </section>
          )}

          <NearbyTips venue={venue} />
        </div>

        <aside className="detail-side">
          {(venue.address || hasPoint) && <section className="side-box">
            <h2 className="h-sm">Kde to je</h2>
            {venue.address && <p>{venue.address}</p>}
            {hasPoint && <>
              {/* Malá mapa OpenStreetMap (bez skriptů a cookies), načte se až při scrollu; odkaz vede na Mapy.cz */}
              <iframe className="mini-map" title={`Mapa: ${venue.name}`} loading="lazy" referrerPolicy="no-referrer"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${(venue.lng - 0.006).toFixed(4)},${(venue.lat - 0.0035).toFixed(4)},${(venue.lng + 0.006).toFixed(4)},${(venue.lat + 0.0035).toFixed(4)}&layer=mapnik&marker=${venue.lat},${venue.lng}`} />
              <a className="mini-map-link" href={`https://mapy.cz/zakladni?source=coor&id=${venue.lng}%2C${venue.lat}&x=${venue.lng}&y=${venue.lat}&z=16`} target="_blank" rel="noreferrer">Otevřít v Mapy.cz<span className="sr-only"> (nové okno)</span> ↗</a>
            </>}
          </section>}
          <StayNearby venue={venue} />
          <section className="side-box side-box--support">
            <p>Pomohlo vám to? Provoz drží komunita.</p>
            <a className="btn btn--support" href={BUY_ME_A_COFFEE_URL} target="_blank" rel="noreferrer">Kupte nám pivo 🍺</a>
          </section>
        </aside>
      </div>

      {/* Reklamní pozice (zatím vypnutá). Nanejvýš jedna, pod obsahem detailu, nikdy v seznamu ani mezi kartami.
      <div className="ad-slot" aria-label="Reklama">
        <ins className="adsbygoogle" style={{ display: 'block' }} data-ad-client="ca-pub-XXXX" data-ad-slot="XXXX" data-ad-format="horizontal" />
      </div>
      */}
    </article>
  )
}
