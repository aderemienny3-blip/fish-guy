'use client'

import { useEffect, useState } from 'react'
import { pickTint } from '@/lib/music/tint'

/** A soft colour wash behind the top of the page, taken from the newest release's cover. Falls back to gold. */
export function TintBackdrop({ src }: { src: string | null }) {
  const [tint, setTint] = useState<string | null>(null)

  useEffect(() => {
    if (!src) return
    let dead = false
    const img = new window.Image()
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = c.height = 16
        const ctx = c.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, 16, 16)
        const t = pickTint(ctx.getImageData(0, 0, 16, 16).data)
        if (!dead && t) setTint(t)
      } catch { /* a cover that cannot be read just keeps the gold wash */ }
    }
    img.src = src
    return () => { dead = true }
  }, [src])

  return <div className="tint-backdrop" aria-hidden="true" style={tint ? ({ '--tint': tint } as React.CSSProperties) : undefined} />
}
