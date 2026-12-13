// SSR vstup pro prerender (scripts/postbuild.mjs). Vykreslí stránku pro danou cestu do HTML řetězce.
import React from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import App from './App'
import { setSsrNearby } from './lib/nearby'

export { getVenues, getVenuesByKraj, getVenueBySlug } from './lib/venues'
export { getNovinky } from './lib/novinky'
export { getStays, STAYS_INDEX } from './lib/stays'
export { KRAJE, SITE_URL } from './lib/constants'
export * from './lib/seo'

// Stejný basename jako v klientu (main.jsx), jinak by se při hydrataci lišily odkazy.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

// nearby = tipy „Co je poblíž“ pro detail místa (public/nearby/<slug>.json), jinak null
export function render(path, { nearby = null } = {}) {
  const location = basename === '/' ? path : basename + path
  setSsrNearby(nearby)
  try {
    return renderToString(
      <React.StrictMode>
        <StaticRouter basename={basename} location={location}>
          <App />
        </StaticRouter>
      </React.StrictMode>,
    )
  } finally {
    setSsrNearby(null)
  }
}
