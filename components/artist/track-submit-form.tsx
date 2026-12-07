"use client";

import { useState, useTransition, type FormEvent } from "react";
import { upload } from "@vercel/blob/client";
import { submitTrack } from "@/app/(site)/artist/upload/actions";

function readDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    let done = false;
    const finish = (fn: () => void) => { if (done) return; done = true; clearTimeout(timer); URL.revokeObjectURL(url); fn(); };
    const timer = setTimeout(() => finish(() => reject(new Error("timeout"))), 8000);
    a.preload = "metadata";
    a.onloadedmetadata = () => finish(() => (Number.isFinite(a.duration) && a.duration > 0 ? resolve(Math.round(a.duration)) : reject(new Error("no duration"))));
    a.onerror = () => finish(() => reject(new Error("unreadable")));
    a.src = url;
  });
}

async function put(folder: string, file: File, onPct: (p: number) => void) {
  const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const blob = await upload(`music/${folder}/${safe}`, file, {
    access: "private",
    handleUploadUrl: "/api/music/upload",
    multipart: file.size > 10 * 1024 * 1024,
    onUploadProgress: (e) => onPct(Math.round(e.percentage)),
  });
  return blob.pathname;
}

const mb = (n: number) => (n / 1024 / 1024).toFixed(1) + " MB";

export function TrackSubmitForm({ artists, genres }: { artists: { id: string; name: string }[]; genres: string[] }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [manualSeconds, setManualSeconds] = useState(false);
  const [, start] = useTransition();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fd = new FormData(e.currentTarget);
    const mp3 = fd.get("mp3") as File;
    const preview = fd.get("preview") as File;
    const wav = fd.get("wav") as File;
    const cover = fd.get("cover") as File;
    if (!mp3?.size) return setMsg("Choose the full MP3 first.");
    if (fd.get("isFreeToStream") !== "on" && !preview?.size) return setMsg("Add a 30-second preview, or tick 'Free to stream'.");
    if (preview?.size) {
      try {
        const ps = await readDuration(preview);
        if (ps > 45) return setMsg(`Your preview is ${Math.round(ps)} seconds long. Cut it to about 30 seconds, from the best part of the song, so the full track is not given away.`);
        if (ps < 10) return setMsg(`Your preview is only ${Math.round(ps)} seconds long. Use about 30 seconds so listeners hear enough to want the full track.`);
      } catch { /* the upload step reports unreadable files */ }
    }
    setBusy(true);
    try {
      if (!manualSeconds) {
        setMsg("Reading track length…");
        try {
          fd.set("durationSeconds", String(await readDuration(mp3)));
        } catch {
          setManualSeconds(true);
          setMsg("Your browser could not read the track length. Type it in seconds below (3:25 is 205), then press the button again.");
          setBusy(false);
          return;
        }
      } else if (!(Number(fd.get("durationSeconds")) > 0)) {
        setMsg("Type the track length in seconds.");
        setBusy(false);
        return;
      }
      const step = async (text: string, folder: string, file: File) => {
        setMsg(`${text} 0%`);
        return put(folder, file, (p) => setMsg(`${text} ${p}% (${mb(file.size)})`));
      };
      fd.set("mp3Path", await step("Uploading full MP3…", "full", mp3));
      if (preview?.size) fd.set("previewPath", await step("Uploading preview…", "preview", preview));
      if (wav?.size) fd.set("wavPath", await step("Uploading WAV…", "wav", wav));
      if (cover?.size) fd.set("coverPath", await step("Uploading cover art…", "cover", cover));
      for (const k of ["mp3", "preview", "wav", "cover"]) fd.delete(k);
      setMsg("Sending to Fish Guy…");
      start(async () => {
        try {
          await submitTrack(fd);
        } catch (err) {
          if (((err as { digest?: string })?.digest ?? "").startsWith("NEXT_REDIRECT")) throw err;
          setMsg("Your files uploaded, but the track could not be saved. Please press the button again.");
          setBusy(false);
        }
      });
    } catch (err) {
      const m = err instanceof Error ? err.message : "";
      setMsg(/not allowed/i.test(m) ? "Your sign-in expired. Sign in again, then retry." : `Upload failed${m ? `: ${m}` : "."} Check your connection and try again.`);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="account-card">
      {artists.length > 1 ? (
        <label>Artist<select name="artistId" required>{artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      ) : (
        <input type="hidden" name="artistId" value={artists[0].id} />
      )}
      <label>Track title<input name="title" required maxLength={120} /></label>
      <label>Genre<select name="genre" required>{genres.map((g) => <option key={g}>{g}</option>)}</select></label>
      <label>Mood (optional)<input name="mood" maxLength={60} /></label>
      <label>Price in naira<input name="price" inputMode="decimal" defaultValue="0" /></label>
      <label className="account-note"><input type="checkbox" name="isFreeToStream" /> Free to stream: the full track plays for everyone, no price needed.</label>
      <label>Full MP3 (best: 320 kbps)<input name="mp3" type="file" accept="audio/mpeg,.mp3" required /></label>
      <label>30-second preview MP3 (needed unless free to stream)<input name="preview" type="file" accept="audio/mpeg,.mp3" /></label>
      <small className="account-note">Pick the best 30 seconds, usually the first chorus, not the intro. Add a short fade-out at the end. Listeners decide to buy from this clip.</small>
      <label>WAV for buyers (optional)<input name="wav" type="file" accept="audio/wav,.wav" /></label>
      <label>Cover art (optional, JPG, PNG or WebP)<input name="cover" type="file" accept="image/jpeg,image/png,image/webp" /></label>
      {manualSeconds && <label>Track length in seconds<input name="durationSeconds" inputMode="numeric" required /></label>}
      <label>Copyright owner (leave blank if it is you)<input name="copyrightOwner" maxLength={120} /></label>
      <label>ISRC (optional, like NGABC2400001)<input name="isrc" maxLength={20} /></label>
      <label className="account-note"><input type="checkbox" name="syncAvailable" /> Brands and film makers may ask to license this track for video, ads or shows. Fish Guy will ask me before anything is agreed.</label>
      <label className="account-note"><input type="checkbox" name="rightsConfirmed" required /> I own this music, or have the rights to release it, including any samples, and I accept the <a href="/artist-terms" target="_blank" rel="noreferrer">Artist terms</a>.</label>
      <button className="button button-gold" type="submit" disabled={busy}>{busy ? "Working…" : "Send for review"}</button>
      {msg && <p className="account-note" aria-live="polite">{msg}</p>}
    </form>
  );
}
