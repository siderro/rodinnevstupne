// Ikony úrovní do brand/icons/tier-*.svg ze stejných postaviček, jaké kreslí web (src/lib/figures.js).
// Spuštění: node scripts/gen-tier-icons.mjs
import { writeFileSync } from 'node:fs'
import { TIER_FIGURES, tierSvg } from '../src/lib/figures.js'

for (const key of Object.keys(TIER_FIGURES)) {
  writeFileSync(new URL(`../brand/icons/tier-${key}.svg`, import.meta.url), tierSvg(key) + '\n')
  console.log(`brand/icons/tier-${key}.svg`)
}
