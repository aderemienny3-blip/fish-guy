// Phase 1 patch: point the site stylesheets at the new design tokens.
//   Georgia / Times serif  ->  var(--font-display, <same fallback>)
//   Arial body font        ->  var(--font-body, <same fallback>)
//   two dim greys used for words (4.1:1 on black) -> the muted token #9a9585 (6.6:1), so small text passes 4.5:1
// Safe to run more than once.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = join(process.cwd(), 'app', '(site)')
let changed = 0
let already = 0

const rules = [
  // font-family: Georgia, 'Times New Roman', serif   (any spacing, with or without the Times part)
  { re: /font-family:\s*Georgia,\s*(?:'Times New Roman',\s*)?serif/g, to: "font-family: var(--font-display, Georgia, 'Times New Roman', serif)" },
  { re: /font-family:\s*Arial,\s*Helvetica,\s*sans-serif/g, to: 'font-family: var(--font-body, Arial, Helvetica, sans-serif)' },
  // text colour only (not borders or backgrounds)
  { re: /(?<![-\w])color:\s*#777367\b/g, to: 'color: #9a9585' },
  { re: /(?<![-\w])color:\s*#777161\b/g, to: 'color: #9a9585' },
]

for (const f of readdirSync(dir).filter((n) => n.endsWith('.css')).sort()) {
  const path = join(dir, f)
  const before = readFileSync(path, 'utf8')
  let after = before
  for (const r of rules) after = after.replace(r.re, r.to)
  if (after !== before) {
    writeFileSync(path, after)
    changed++
    console.log('patched ', f)
  } else {
    already++
  }
}

if (changed === 0) console.log('already done (no stylesheet needed changes)')
else console.log(`All done. ${changed} stylesheet${changed === 1 ? '' : 's'} updated, ${already} left as they were.`)
