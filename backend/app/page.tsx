export default function HomePage() {
  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: "2rem" }}>
      <h1>Kampus Cloud Storage — API Server</h1>
      <p>Proyek: Atsal Wirdiansyah Putra_241011700407_UAS_Cloud Computing</p>
      <p>
        Endpoint API tersedia pada prefix <code>/api/*</code> (Health check:{" "}
        <a href="/api/health">/api/health</a>).
      </p>
    </main>
  );
}
