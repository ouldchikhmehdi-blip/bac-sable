// Fonction serverless (Vercel) : interroge l'API Freesound et renvoie
// PLUSIEURS aperçus MP3 de bisous distincts (un par cœur).
// La clé reste côté serveur.
//
// Configure la clé via la variable d'environnement FREESOUND_API_KEY
// (obtenue sur https://freesound.org/apiv2/apply/).
const FREESOUND_API_KEY = process.env.FREESOUND_API_KEY;

const SEARCH_URL = "https://freesound.org/apiv2/search/text/";

export default async function handler(req, res) {
  try {
    if (!FREESOUND_API_KEY) {
      res.status(500).json({ error: "FREESOUND_API_KEY non configurée" });
      return;
    }

    // Nombre de bisous demandés (par défaut 6, borné à [1, 12]).
    const count = Math.min(Math.max(parseInt(req.query?.count, 10) || 6, 1), 12);

    const params = new URLSearchParams({
      query: "kiss",
      filter: "duration:[0.2 TO 3]",
      fields: "id,name,username,url,previews,license",
      page_size: "100",
      token: FREESOUND_API_KEY,
    });

    const apiRes = await fetch(`${SEARCH_URL}?${params.toString()}`);
    if (!apiRes.ok) {
      const body = await apiRes.text();
      res.status(502).json({ error: "Freesound API error", status: apiRes.status, body });
      return;
    }

    const data = await apiRes.json();
    const results = (data.results || []).filter((r) => r.previews);
    if (results.length === 0) {
      res.status(404).json({ error: "Aucun bisou trouvé" });
      return;
    }

    // Mélange (Fisher-Yates) puis prend `count` sons DISTINCTS.
    for (let i = results.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [results[i], results[j]] = [results[j], results[i]];
    }

    const sounds = results.slice(0, count).map((s) => ({
      preview: s.previews["preview-hq-mp3"] || s.previews["preview-lq-mp3"],
      name: s.name,
      username: s.username,
      url: s.url,
      license: s.license,
    }));

    // Cache court côté CDN pour rester gentil avec le quota Freesound.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
    res.status(200).json({ sounds });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur", detail: String(err) });
  }
}
