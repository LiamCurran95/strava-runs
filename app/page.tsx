import Link from "next/link";

export default function Home() {
  return (
    <main style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center" }}>
      <Link href="/prototype/map" style={{ fontSize: 18, textDecoration: "underline" }}>
        View map prototype →
      </Link>
    </main>
  );
}
