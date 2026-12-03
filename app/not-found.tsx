import Link from "next/link";

export const metadata = { title: "Page not found | Fish Guy" };

export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center", background: "#0A0A0A", color: "#F5F1E6", fontFamily: "system-ui, sans-serif" }}>
      <p style={{ color: "#D4AF37", letterSpacing: 3, fontSize: 12, margin: 0 }}>ERROR 404</p>
      <h1 style={{ fontSize: 34, margin: "12px 0" }}>We could not find that page.</h1>
      <p style={{ color: "#9A9585", maxWidth: 420 }}>The link may be old or mistyped. Here is where most people want to go.</p>
      <p style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 20 }}>
        <Link href="/shop" style={{ background: "#D4AF37", color: "#0A0A0A", padding: "12px 20px", borderRadius: 999, fontWeight: 600, textDecoration: "none" }}>Shop frozen food</Link>
        <Link href="/sounds" style={{ border: "1px solid #D4AF37", color: "#D4AF37", padding: "12px 20px", borderRadius: 999, textDecoration: "none" }}>Fish Guy Sounds</Link>
        <Link href="/" style={{ border: "1px solid #3a372c", color: "#F5F1E6", padding: "12px 20px", borderRadius: 999, textDecoration: "none" }}>Home</Link>
      </p>
    </main>
  );
}
