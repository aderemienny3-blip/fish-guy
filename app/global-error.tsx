"use client";

// Last resort: shows when something breaks so badly that the normal page cannot draw.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center", background: "#0A0A0A", color: "#F5F1E6", fontFamily: "system-ui, sans-serif" }}>
        <main>
          <p style={{ color: "#D4AF37", letterSpacing: 3, fontSize: 12, margin: 0 }}>SOMETHING WENT WRONG</p>
          <h1 style={{ fontSize: 30, margin: "12px 0" }}>Sorry, the site hit a problem.</h1>
          <p style={{ color: "#9A9585" }}>Please try again. If it keeps happening, message us on WhatsApp and we will help with your order.</p>
          <button onClick={reset} style={{ marginTop: 16, background: "#D4AF37", color: "#0A0A0A", border: 0, padding: "12px 22px", borderRadius: 999, fontWeight: 600, cursor: "pointer" }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
