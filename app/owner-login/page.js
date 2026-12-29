export const metadata = {
  title: "Accès privé — Malachite",
  robots: { index: false, follow: false, noarchive: true }
};

export default async function OwnerLogin({ searchParams }) {
  const params = await searchParams;
  const next = typeof params?.next === "string" && params.next.startsWith("/") && !params.next.startsWith("//") ? params.next : "/index.html";
  const failed = params?.error === "1";
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#fff5f8", color: "#3A1224" }}>
      <section style={{ width: "min(100%, 390px)", padding: 26, border: "1px solid #f3ccda", borderRadius: 22, background: "white", boxShadow: "0 12px 40px #3a122410" }}>
        <div style={{ color: "#D81B60", fontWeight: 800, letterSpacing: 2 }}>MALACHITE</div>
        <h1 style={{ fontSize: 24, margin: "10px 0 6px" }}>Espace de recette privé</h1>
        <p style={{ color: "#7A5566", marginTop: 0 }}>Connecte-toi avec les identifiants du propriétaire pour accéder à cette version de test.</p>
        {failed ? <p role="alert" style={{ color: "#b42318" }}>Identifiants incorrects. Réessaie.</p> : null}
        <form action="/api/owner-login" method="post" style={{ display: "grid", gap: 14 }}>
          <input type="hidden" name="next" value={next} />
          <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>Identifiant
            <input name="username" autoComplete="username" required style={{ padding: 12, border: "1px solid #e9b9cb", borderRadius: 10 }} />
          </label>
          <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>Mot de passe
            <input name="password" type="password" autoComplete="current-password" required style={{ padding: 12, border: "1px solid #e9b9cb", borderRadius: 10 }} />
          </label>
          <button type="submit" style={{ padding: 13, border: 0, borderRadius: 12, background: "#D81B60", color: "white", fontWeight: 700 }}>Ouvrir Malachite</button>
        </form>
        <p style={{ color: "#7A5566", fontSize: 12, marginBottom: 0 }}>Session privée de 30 minutes. À expiration, une nouvelle connexion sera demandée.</p>
      </section>
    </main>
  );
}
