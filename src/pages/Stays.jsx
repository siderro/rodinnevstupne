import { Link } from 'react-router-dom'
import { getStays } from '../lib/stays'
import { KRAJE, krajFull } from '../lib/constants'
import { staysMeta } from '../lib/seo'
import { useHead } from '../lib/useHead'
import StayCard from '../components/StayCard'
import BetaBadge from '../components/BetaBadge'

export default function Stays() {
  useHead(staysMeta())
  const stays = getStays()
  const inside = stays.filter((s) => s.catalog_venue)
  const rest = stays.filter((s) => !s.catalog_venue)
  const byKraj = KRAJE.map((k) => [k, rest.filter((s) => s.kraj === k)]).filter(([, list]) => list.length)

  return (
    <>
      <section className="hero">
        <h1>Kde se vyspíte všichni <BetaBadge /></h1>
        <p className="lead">
          Ubytování, kde se vejde velká rodina. Jedna jednotka pro 6 a víc lidí, nebo rodinná postel, kde spíte všichni spolu.
        </p>
        <p className="stay-intro">
          U vstupného ukazujeme jednu ověřenou cenu pro celou rodinu. U ubytování to nejde, cena se mění podle termínu,
          délky pobytu i věku dětí. Proto u každého tipu najdete hlavně to, co se nemění: kolik lidí se vejde do jedné
          jednotky, jak se tam spí a jaké jsou podmínky pro děti. Cenu uvádíme jen orientačně, s datem a zdrojem.
          Sekce je ve zkušebním provozu a roste z tipů od vás.
        </p>
        <p className="meta">Žádné provize ani placená pořadí. Rezervujete přímo u ubytování.</p>
      </section>

      {inside.length > 0 && (
        <section className="stay-section" aria-labelledby="h-areal">
          <h2 id="h-areal">Přespat přímo v areálu</h2>
          <p className="meta">
            Zoo, zámek nebo muzeum s vlastním ubytováním: večer zůstanete, ráno jste první u vchodu.
            Všechna tato místa jsou i v našem katalogu výletů s rodinným vstupným.
          </p>
          <div className="grid">{inside.map((s) => <StayCard key={s.slug} stay={s} />)}</div>
        </section>
      )}

      {byKraj.map(([k, list]) => (
        <section key={k} className="stay-section" aria-labelledby={`h-${k}`}>
          <h2 id={`h-${k}`}>{krajFull(k)}</h2>
          <div className="grid">{list.map((s) => <StayCard key={s.slug} stay={s} />)}</div>
        </section>
      ))}

      <section className="notice stay-cta">
        <p><strong>Víte o ubytování, kde se vyspí celá velká rodina?</strong> Postel u zdi, rodinné letiště, chalupa pro 8.
          {' '}<Link to="/tip/">Napište nám</Link> (do poznámky stačí „ubytování“), tip ověříme a přidáme.</p>
      </section>
    </>
  )
}
