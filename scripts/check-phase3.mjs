// Phase 3 check: run this after unzipping fish-guy-phase3.zip.
// Phase 3 builds on Phase 1 (design system and navigation) and Phase 2 (homepage and discovery).
// This confirms both are installed and that the Phase 3 files landed, so a missing step shows up now and not as a build error.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const has = (rel) => existsSync(join(root, rel))
const problems = []

const earlier = [
  ['Phase 1', 'app/(site)/tokens.css'],
  ['Phase 1', 'components/nav/site-nav.tsx'],
  ['Phase 2', 'app/(site)/discovery.css'],
  ['Phase 2', 'lib/shop/sort.ts'],
  ['Phase 2', 'components/shop/shop-controls.tsx'],
  ['Phase 2', 'public/brand/fish-guy-logo.svg'],
]
for (const [phase, f] of earlier) if (!has(f)) problems.push(`${phase} file missing: ${f}`)

const phase3 = [
  'app/(site)/cart.css',
  'components/shop/cart-toast.tsx',
  'components/shop/cart-bar.tsx',
  'components/shop/sticky-buy.tsx',
  'components/shop/checkout-progress.tsx',
  'lib/shop/related.ts',
]
for (const f of phase3) if (!has(f)) problems.push(`Phase 3 file missing: ${f}`)

try {
  const m = readFileSync(join(root, 'app/manifest.ts'), 'utf8')
  if (!/start_url:\s*"\/"/.test(m)) problems.push('app/manifest.ts does not start the app on the homepage (start_url should be "/")')
  if (/Frozen Food Delivery/i.test(m.match(/name:\s*"[^"]*"/)?.[0] ?? '')) problems.push('app/manifest.ts still has the tagline in the app name (it should be just FISH GUY)')
} catch { problems.push('Could not read app/manifest.ts. Run this from the project folder.') }

if (problems.length) {
  console.log('Phase 3 check found problems:')
  for (const p of problems) console.log('  - ' + p)
  console.log('\nInstall Phase 1 and Phase 2 first (their zips, in order), then unzip Phase 3 again.')
  process.exit(1)
}
console.log('Phase 3 check passed: Phases 1 and 2 are installed and the Phase 3 files are in place. The app opens on the homepage and is named FISH GUY.')
