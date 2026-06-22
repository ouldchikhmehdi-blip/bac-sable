// Fonction serverless (Vercel) : compteur partagé entre TOUS les visiteurs,
// stocké dans Supabase (table public.counters).
//   GET  /api/count  -> { value }            lit la valeur actuelle
//   POST /api/count  -> { value }            +1 atomique, renvoie la nouvelle valeur
//
// La clé "publishable" Supabase est conçue pour être publique (protégée par RLS),
// mais on la garde configurable via variables d'environnement.
const SUPABASE_URL =
  process.env.SUPABASE_URL || "https://oapebydqgsbgtwsqzpbf.supabase.co";
const SUPABASE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_oWSRgkJ-86eqxlKjRC0jWA_HI8jteoz";
const COUNTER = "hearts";

export default async function handler(req, res) {
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };

  try {
    if (req.method === "POST") {
      // Incrément atomique côté base : aucun clic perdu, même en simultané.
      const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/increment_counter`, {
        method: "POST",
        headers,
        body: JSON.stringify({ counter_name: COUNTER }),
      });
      if (!r.ok) throw new Error(`Supabase RPC ${r.status} ${await r.text()}`);
      const value = await r.json();
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ value: Number(value) });
      return;
    }

    // GET : simple lecture de la valeur partagée.
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/counters?name=eq.${COUNTER}&select=value`,
      { headers }
    );
    if (!r.ok) throw new Error(`Supabase ${r.status} ${await r.text()}`);
    const rows = await r.json();
    const value = rows[0] ? Number(rows[0].value) : 0;
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ value });
  } catch (err) {
    res.status(500).json({ error: "Erreur compteur", detail: String(err) });
  }
}
