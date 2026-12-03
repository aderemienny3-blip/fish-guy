"use client";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-[#D4AF37]">Something went wrong</p>
      <h1 className="mt-3 font-serif text-3xl">This page could not load.</h1>
      <p className="mt-2 text-sm text-[#9A9585]">The error has been recorded. Try again, or go back and use a different page.</p>
      <button type="button" onClick={reset} className="mt-6 rounded-md bg-[#D4AF37] px-5 py-2 text-sm font-medium text-black">Try again</button>
    </main>
  );
}
