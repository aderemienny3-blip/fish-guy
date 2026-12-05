// Player and footer kit: footer groups, mini player on phones, accessibility, links that no longer restart the music.
// Safe to re-run. No database change.
import fs from "node:fs";
for (const f of ["components/music/music-player.tsx", "components/music/site-shell.tsx", "app/(site)/layout.tsx", "app/(site)/sync/actions.ts"]) {
  if (!fs.existsSync(f)) { console.log(`Stop: ${f} is missing. Install the earlier zips first (through hardening), then run this again.`); process.exit(1); }
}
let problems = 0;
function patch(file, steps) {
  if (!fs.existsSync(file)) { console.log(`SKIP ${file} (not found)`); problems++; return; }
  const raw = fs.readFileSync(file, "utf8");
  const crlf = raw.includes("\r\n");
  let src = raw.replace(/\r\n/g, "\n");
  let changed = false;
  for (const { label, done, from, to, all } of steps) {
    if (src.includes(done)) { console.log(`ok   ${file}: ${label} (already done)`); continue; }
    if (!src.includes(from)) { console.log(`SKIP ${file}: ${label} (anchor not found)`); problems++; continue; }
    src = all ? src.split(from).join(to) : src.replace(from, () => to); changed = true; console.log(`done ${file}: ${label}`);
  }
  if (changed) fs.writeFileSync(file, crlf ? src.replace(/\n/g, "\r\n") : src);
}

// Turns <a href="/x">..</a> into <Link href="/x">..</Link> so the page changes without a reload and the music keeps playing.
function toLink(file, hrefs) {
  const steps = hrefs.map((href) => ({
    label: `link ${href}`, done: `<Link href="${href}"`, from: `<a href="${href}"`,
    to: `<Link href="${href}"`,
  }));
  if (!fs.existsSync(file)) { console.log(`SKIP ${file} (not found)`); problems++; return; }
  const raw = fs.readFileSync(file, "utf8");
  const crlf = raw.includes("\r\n");
  let src = raw.replace(/\r\n/g, "\n");
  let changed = false;
  for (const s of steps) {
    if (src.includes(s.done)) { console.log(`ok   ${file}: ${s.label} (already done)`); continue; }
    const i = src.indexOf(s.from);
    if (i < 0) { console.log(`SKIP ${file}: ${s.label} (anchor not found)`); problems++; continue; }
    const j = src.indexOf("</a>", i);
    if (j < 0) { console.log(`SKIP ${file}: ${s.label} (no closing tag)`); problems++; continue; }
    src = src.slice(0, i) + s.to + src.slice(i + s.from.length, j) + "</Link>" + src.slice(j + 4);
    changed = true; console.log(`done ${file}: ${s.label}`);
  }
  if (changed && !/import Link from ["']next\/link["']/.test(src)) src = `import Link from "next/link";\n` + src;
  if (changed) fs.writeFileSync(file, crlf ? src.replace(/\n/g, "\r\n") : src);
}

const PF = "components/music/music-player.tsx";
patch(PF, [
  { label: "icons", done: "ChevronDown, ChevronUp", from: "import { Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'\n", to: "import { ChevronDown, ChevronUp, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'\nimport Link from 'next/link'\nimport { clock, coverAlt } from '@/lib/music/a11y'\n" },
  { label: "storage key", done: "COMPACT_KEY", from: "const VOLUME_KEY = 'fish-guy-sounds-volume-v1'\n", to: "const VOLUME_KEY = 'fish-guy-sounds-volume-v1'\nconst COMPACT_KEY = 'fish-guy-sounds-compact-v1'\n" },
  {
    label: "compact state and height", done: "const asideRef",
    from: "  const [fullOpen, setFullOpen] = useState(false)\n",
    to: `  const [fullOpen, setFullOpen] = useState(false)
  const asideRef = useRef<HTMLElement>(null)
  const [compact, setCompact] = useState(false)
  // Small phones start with the slim bar. The choice is remembered.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COMPACT_KEY)
      setCompact(saved === null ? window.matchMedia('(max-width: 480px)').matches : saved === 'true')
    } catch { /* storage unavailable */ }
  }, [])
  const toggleCompact = () => setCompact((v) => {
    const next = !v
    try { window.localStorage.setItem(COMPACT_KEY, String(next)) } catch { /* storage unavailable */ }
    return next
  })
  // Tells the page how tall the bar really is, so the page padding and the floating buttons always clear it.
  useEffect(() => {
    const el = asideRef.current
    if (!el) return
    const root = document.documentElement
    const set = () => root.style.setProperty('--player-h', \`\${Math.ceil(el.getBoundingClientRect().height)}px\`)
    set()
    if (typeof ResizeObserver === 'undefined') return () => root.style.removeProperty('--player-h')
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => { ro.disconnect(); root.style.removeProperty('--player-h') }
  }, [])
`,
  },
  {
    label: "bar markup", done: "player-sliver",
    from: "    <aside className={`mini-player ${currentTrack ? '' : 'is-idle'}`} aria-label=\"Music player\">\n",
    to: "    <aside ref={asideRef} className={`mini-player ${currentTrack ? '' : 'is-idle'} ${compact ? 'is-compact' : ''}`} aria-label=\"Music player\">\n      <span className=\"player-sr\" role=\"status\" aria-live=\"polite\">{currentTrack ? `${isPlaying ? 'Playing' : 'Paused'}: ${currentTrack.title} by ${currentTrack.artistName}` : ''}</span>\n      {currentTrack && <span className=\"player-sliver\" aria-hidden=\"true\" style={{ width: `${maxDuration ? Math.min(100, (currentTime / maxDuration) * 100) : 0}%` }} />}\n",
  },
  { label: "cover alt", done: "coverAlt(currentTrack.title", from: "alt={`${currentTrack.title} cover art`}", to: "alt={coverAlt(currentTrack.title, currentTrack.artistName)}" },
  {
    label: "preview link", done: "<Link className=\"player-preview\"",
    from: "<a className=\"player-preview\" href={`/sounds/${currentTrack.slug}`}>30-second preview · Get the full track</a>",
    to: "<Link className=\"player-preview\" href={`/sounds/${currentTrack.slug}`}>30-second preview · Get the full track</Link>",
  },
  {
    label: "collapse button", done: "player-collapse",
    from: "<SkipForward aria-hidden=\"true\" /></button>\n        </div>\n        <div className=\"player-progress\">",
    to: "<SkipForward aria-hidden=\"true\" /></button>\n          <button className=\"player-icon-button player-collapse\" type=\"button\" aria-label={compact ? 'Expand player' : 'Make player smaller'} aria-expanded={!compact} onClick={toggleCompact}>{compact ? <ChevronUp aria-hidden=\"true\" /> : <ChevronDown aria-hidden=\"true\" />}</button>\n        </div>\n        <div className=\"player-progress\">",
  },
  { label: "position text", done: "aria-valuetext={`${clock(currentTime)}", from: "<input aria-label=\"Track position\" type=\"range\" min=\"0\" max={maxDuration || 1}", to: "<input aria-label=\"Track position\" aria-valuetext={`${clock(currentTime)} of ${clock(maxDuration)}`} type=\"range\" min=\"0\" max={maxDuration || 1}" },
  { label: "volume text", done: "aria-valuetext={isMuted ? 'Muted'", from: "<input aria-label=\"Volume\" type=\"range\"", to: "<input aria-label=\"Volume\" aria-valuetext={isMuted ? 'Muted' : `${Math.round(volume * 100)} percent`} type=\"range\"" },
]);

patch("components/music/now-playing.tsx", [
  { label: "imports", done: "coverAlt", from: "import { formatDuration } from '@/lib/music/format'\n", to: "import { formatDuration } from '@/lib/music/format'\nimport { clock, coverAlt } from '@/lib/music/a11y'\n" },
  { label: "cover alt", done: "coverAlt(track.title", from: "alt={`${track.title} cover art`}", to: "alt={coverAlt(track.title, track.artistName)}" },
  { label: "close button focus", done: "autoFocus", from: "<button type=\"button\" className=\"now-playing-close\"", to: "<button type=\"button\" autoFocus className=\"now-playing-close\"" },
  { label: "position text", done: "aria-valuetext", from: "<input aria-label=\"Track position\" type=\"range\"", to: "<input aria-label=\"Track position\" aria-valuetext={`${clock(currentTime)} of ${clock(max)}`} type=\"range\"" },
]);

const simple = (file, from, to, done) => patch(file, [{ label: "cover alt", done, from, to }]);
simple("app/(site)/library/page.tsx", "alt={`${item.title} cover art`}", "alt={coverAlt(item.title, item.artistName)}", "coverAlt(item.title");
simple("app/(site)/sounds/[trackSlug]/page.tsx", "alt={`${track.title} cover art`}", "alt={coverAlt(track.title, track.artistName)}", "coverAlt(track.title");
simple("components/music/track-card.tsx", "alt={`${track.title} cover art`}", "alt={coverAlt(track.title, track.artistName)}", "coverAlt(track.title");
simple("components/music/hero-release.tsx", "alt={`${track.title} cover art`}", "alt={coverAlt(track.title, track.artistName)}", "coverAlt(track.title");
simple("components/music/quick-picks.tsx", "alt={`${p.title} cover art`}", "alt={p.track ? coverAlt(p.title, p.track.artistName) : `Cover art for playlist ${p.title}`}", "coverAlt(p.title");
// the import line for each file that uses coverAlt
for (const f of ["app/(site)/library/page.tsx", "app/(site)/sounds/[trackSlug]/page.tsx", "components/music/track-card.tsx", "components/music/hero-release.tsx", "components/music/quick-picks.tsx"]) {
  if (!fs.existsSync(f)) continue;
  const raw = fs.readFileSync(f, "utf8");
  if (raw.includes("coverAlt") && !raw.includes("@/lib/music/a11y")) {
    const crlf = raw.includes("\r\n");
    let s = raw.replace(/\r\n/g, "\n");
    const m = s.match(/^(import[^\n]*\n)/);
    // after a leading 'use client' line if there is one
    const useClient = s.match(/^(['"]use client['"];?\n\n?)/);
    const at = useClient ? useClient[0].length : 0;
    s = s.slice(0, at) + "import { coverAlt } from '@/lib/music/a11y'\n" + s.slice(at);
    fs.writeFileSync(f, crlf ? s.replace(/\n/g, "\r\n") : s);
    console.log(`done ${f}: import coverAlt`);
  }
}

const FOOT = [
  '      <nav className="footer-links" aria-label="Footer navigation">',
  '        <Link href="/shop">Shop</Link>',
].join("\n");
patch("components/music/site-shell.tsx", [
  {
    label: "footer groups", done: "footer-groups",
    from: `      <nav className="footer-links" aria-label="Footer navigation">
        <Link href="/shop">Shop</Link>
        {music && <Link href="/sounds">Sounds</Link>}
        {music && <Link href="/library">My library</Link>}
        <Link href="/account">My account</Link>
        <Link href="/student">Student discount</Link>
        {music && <Link href="/advertise">Advertise your music</Link>}
        {music && <Link href="/sounds/apply">Artist application</Link>}
        {music && <Link href="/report-track">Report a copyright issue</Link>}
        {music && <Link href="/artist/login">Artist sign in</Link>}
        <Link href="/business">Order for your business</Link>
        <Link href="/bulk">Bulk and event orders</Link>
        {music && <Link href="/label/login">Label sign in</Link>}
        <Link href="/delivery-refunds">Delivery &amp; refunds</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/contact">Contact</Link>
      </nav>
`,
    to: `      <div className="footer-groups">
        <div className="footer-group">
          <h2 className="footer-heading">Shop &amp; help</h2>
          <nav className="footer-links" aria-label="Shop and company links">
            <Link href="/shop">Shop</Link>
            <Link href="/account">My account</Link>
            <Link href="/student">Student discount</Link>
            <Link href="/business">Order for your business</Link>
            <Link href="/bulk">Bulk and event orders</Link>
            <Link href="/delivery-refunds">Delivery &amp; refunds</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
        {music && (
          <div className="footer-group">
            <h2 className="footer-heading">Fish Guy Sounds</h2>
            <nav className="footer-links" aria-label="Fish Guy Sounds links">
              <Link href="/sounds">Sounds</Link>
              <Link href="/library">My library</Link>
              <Link href="/artist/login">Artist sign in</Link>
              <Link href="/label/login">Label sign in</Link>
              <Link href="/advertise">Advertise your music</Link>
              <Link href="/sounds/apply">Artist application</Link>
              <Link href="/sync">License music</Link>
              <Link href="/report-track">Report a copyright issue</Link>
            </nav>
          </div>
        )}
      </div>
`,
  },
  { label: "empty cover label", done: "(image not uploaded yet)", from: "aria-label={`${alt} artwork not available`}", to: "aria-label={`${alt} (image not uploaded yet)`}" },
]);

patch("app/(site)/layout.tsx", [
  { label: "css", done: 'import "./player-layout.css";', from: 'import "./messages.css";\n', to: 'import "./messages.css";\nimport "./player-layout.css";\n' },
]);

toLink("app/(site)/terms/page.tsx", ["/delivery-refunds", "/contact"]);
toLink("app/(site)/delivery-refunds/page.tsx", ["/contact"]);
toLink("app/(site)/privacy/page.tsx", ["/contact"]);
toLink("app/(site)/shop/page.tsx", ["/shop#add-ons"]);

console.log(problems ? `\n${problems} step(s) skipped. Send me the SKIP lines.` : "\nAll done.");
