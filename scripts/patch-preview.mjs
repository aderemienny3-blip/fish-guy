// Fish Guy kit 11: better previews. Safe to run more than once.
import fs from "node:fs";
let failed = false;
const say = (m) => console.log(m);
function edit(file, label, fn) {
  if (!fs.existsSync(file)) { failed = true; return say(`MISSING  ${file}: file not found`); }
  const src = fs.readFileSync(file, "utf8");
  const out = fn(src);
  if (out === "done") return say(`already done  ${file} (${label})`);
  if (out === null) { failed = true; return say(`MISSING  ${file}: ${label}`); }
  fs.writeFileSync(file, out);
  say(`patched  ${file} (${label})`);
}

edit("components/music/music-player.tsx", "fade out and preview-ended message", (s) => {
  if (s.includes("was a preview of")) return "done";
  const a = "    if (audio.currentTime >= 30) recordCurrentPlay()\n  }\n";
  const b = "    if ((audioRef.current?.currentTime ?? 0) >= 30) recordCurrentPlay()\n    const next = pick(1)\n";
  if (!s.includes(a) || !s.includes(b)) return null;
  let o = s.replace(a, `    if (audio.currentTime >= 30) recordCurrentPlay()
    // Previews fade out over their last two seconds so they end on purpose, not mid-beat.
    if (Number.isFinite(audio.duration)) {
      const left = audio.duration - audio.currentTime
      const v = isPreview && left < 2 ? Math.max(0, (left / 2) * volume) : volume
      if (Math.abs(audio.volume - v) > 0.02) audio.volume = v
    }
  }
`);
  o = o.replace(b, `    if ((audioRef.current?.currentTime ?? 0) >= 30) recordCurrentPlay()
    if (isPreview && currentRef.current) say(\`That was a preview of \${currentRef.current.title}. Open its page to get the full track.\`)
    const next = pick(1)
`);
  return o;
});

edit("components/artist/track-submit-form.tsx", "preview guidance and length check", (s) => {
  if (s.includes("best 30 seconds")) return "done";
  const label = '<label>30-second preview MP3 (needed unless free to stream)<input name="preview" type="file" accept="audio/mpeg,.mp3" /></label>';
  const check = "    setBusy(true);\n    try {\n      if (!manualSeconds) {";
  if (!s.includes(label) || !s.includes(check)) return null;
  let o = s.replace(label, label + '\n      <small className="account-note">Pick the best 30 seconds, usually the first chorus, not the intro. Add a short fade-out at the end. Listeners decide to buy from this clip.</small>');
  o = o.replace(check, `    if (preview?.size) {
      try {
        const ps = await readDuration(preview);
        if (ps > 45) return setMsg(\`Your preview is \${Math.round(ps)} seconds long. Cut it to about 30 seconds, from the best part of the song, so the full track is not given away.\`);
        if (ps < 10) return setMsg(\`Your preview is only \${Math.round(ps)} seconds long. Use about 30 seconds so listeners hear enough to want the full track.\`);
      } catch { /* the upload step reports unreadable files */ }
    }
` + check);
  return o;
});

edit("components/admin/TrackUploadForm.tsx", "preview guidance", (s) => {
  if (s.includes("best 30 seconds")) return "done";
  const t = "30-second preview MP3 (required unless free to stream)";
  if (!s.includes(t)) return null;
  return s.replace(t, t + ". Use the best 30 seconds, usually the first chorus, with a short fade-out");
});

say(failed ? "\nSome steps could not be applied. Send me the MISSING lines." : "\nAll done.");
process.exit(failed ? 1 : 0);
