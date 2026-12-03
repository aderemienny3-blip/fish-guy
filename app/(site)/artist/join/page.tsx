import Link from "next/link";

export const metadata = { title: "Join Fish Guy Sounds as an artist", description: "Apply, sign in with an emailed code, and upload your music for review." };

export default function ArtistJoin() {
  return (
    <main className="page-width utility-page">
      <p className="eyebrow">FISH GUY SOUNDS FOR ARTISTS</p>
      <h1>Get your music on Fish Guy Sounds</h1>
      <p className="utility-intro">Sell and stream your music directly to listeners. You keep control of your price and your rights.</p>
      <ol className="utility-intro">
        <li><strong>Apply.</strong> Tell us who you are and where we can hear you. We review every application.</li>
        <li><strong>Sign in.</strong> Once approved, sign in with a code we email you. No password.</li>
        <li><strong>Upload.</strong> Send tracks from your dashboard. We listen, then publish. You can also allow brands and film makers to ask to license a track.</li>
      </ol>
      <p><Link href="/sounds/apply" className="button button-gold">Apply now</Link> <Link href="/artist/login" className="button button-outline">Already approved? Sign in</Link></p>
      <p className="account-note">Got a personal invite link from Fish Guy? Open that link instead to skip the application.</p>
    </main>
  );
}
