'use client'

import { useState } from 'react'
import '../marketing.css'

/** Copy, WhatsApp, X and Facebook buttons plus a ready-to-post caption. */
export function ShareButtons({ url, caption }: { url: string; caption: string }) {
  const [msg, setMsg] = useState('')
  const [text, setText] = useState(caption)
  const full = `${text} ${url}`.trim()
  const say = (m: string) => { setMsg(m); window.setTimeout(() => setMsg(''), 2500) }
  const copy = async (value: string, done: string) => {
    try { await navigator.clipboard.writeText(value); say(done) }
    catch { say('Could not copy. Press and hold the text to copy it.') }
  }
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  return (
    <div>
      <label htmlFor="share-caption" className="ad-note">Your caption. Change it however you like.</label>
      <textarea id="share-caption" className="share-caption" value={text} onChange={(e) => setText(e.target.value)} maxLength={240} />
      <div className="share-row">
        <button type="button" className="is-primary" onClick={() => copy(url, 'Link copied.')}>Copy link</button>
        <button type="button" onClick={() => copy(full, 'Caption and link copied.')}>Copy caption and link</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(full)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Share on X</a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Share on Facebook</a>
        {canShare && <button type="button" onClick={() => navigator.share({ title: 'Fish Guy Sounds', text, url }).catch(() => {})}>More…</button>}
      </div>
      <p className="ad-note" role="status" aria-live="polite">{msg}</p>
    </div>
  )
}
