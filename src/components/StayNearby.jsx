import { Link } from 'react-router-dom'
import { staysNearVenue, staySleeps } from '../lib/stays'
import { formatKm } from '../lib/nearby'
import { stayPath } from '../lib/seo'
import { track } from '../lib/track'
import BetaBadge from './BetaBadge'

// Box na detailu místa: ubytování ze sekce Ubytování do 25 km (v areálu místa první). Bez výsledku nic.
export default function StayNearby({ venue }) {
  const list = staysNearVenue(venue.slug, { limit: 2 })
  if (!list.length) return null
  const inside = list[0].stay.catalog_venue === venue.slug
  return (
    <section className="side-box stay-nearby" aria-labelledby="stay-near-h">
      <h2 id="stay-near-h" className="h-sm">{inside ? 'Můžete se tu i vyspat' : 'Můžete se ubytovat tady'} <BetaBadge /></h2>
      <ul>
        {list.map(({ stay, km }) => (
          <li key={stay.slug}>
            <Link to={stayPath(stay)} onClick={() => track('stay-odkaz', venue.slug)}>{stay.name}</Link>
            <span className="meta"> · {stay.catalog_venue === venue.slug ? 'přímo v areálu' : formatKm(km)}{staySleeps(stay) ? `, ${staySleeps(stay)}` : ''}</span>
          </li>
        ))}
      </ul>
      <p className="meta"><Link to="/ubytovani/">Ubytování pro velké rodiny</Link></p>
    </section>
  )
}
