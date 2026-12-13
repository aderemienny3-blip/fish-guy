// Phase 2 check: run this after unzipping fish-guy-phase2.zip.
// Phase 2 builds on Phase 1 (design system and navigation). This confirms Phase 1 is installed
// and that the Phase 2 files landed, so a missing step shows up now and not as a build error.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const need = (rel) => existsSync(join(root, rel))
const problems = []

const phase1 = [
  'app/(site)/tokens.css',
  'app/(site)/nav.css',
  'app/fonts',
  'lib/shop/search.ts',
  'lib/shop/nav.ts',
  'scripts/patch-phase1.mjs',
]
for (const f of phase1) if (!need(f)) problems.push('Phase 1 file missing: ' + f)

try {
  const css = readFileSync(join(root, 'app/(site)/site.css'), 'utf8')
  if (!css.includes('var(--font-display')) problems.push('Phase 1 patch not applied: run  node scripts/patch-phase1.mjs')
} catch {
  problems.push('Could not read app/(site)/site.css. Run this from the project folder.')
}

const phase2 = [
  'app/(site)/discovery.css',
  'lib/shop/sort.ts',
  'components/shop/shop-controls.tsx',
  'components/shop/product-card.tsx',
  'components/shop/home-reviews.tsx',
  'public/brand/fish-guy-logo.svg',
  'public/brand/fish-guy-horizontal.svg',
  'public/brand/fish-guy-mark.svg',
  'public/icons/icon-512.png',
  'app/favicon.ico',
]
for (const f of phase2) if (!need(f)) problems.push('Phase 2 file missing: ' + f)

if (problems.length) {
  console.log('Phase 2 check found problems:')
  for (const p of problems) console.log('  - ' + p)
  console.log('\nInstall Phase 1 first (fish-guy-phase1.zip, then node scripts/patch-phase1.mjs), then unzip Phase 2 again.')
  process.exit(1)
}
console.log('Phase 2 check passed: Phase 1 is installed and the Phase 2 files are in place.')
