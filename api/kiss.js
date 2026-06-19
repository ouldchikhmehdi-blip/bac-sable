// Fonction serverless (Vercel) : interroge l'API Freesound et renvoie
// l'URL d'un aperçu MP3 de bisou. La clé reste côté serveur.
//
// Configure la clé via la variable d'environnement FREESOUND_API_KEY.
// Le repli ci-dessous permet une démo immédiate — pense à la régénérer
// sur https://freesound.org/apiv2/apply/ puisqu'elle est publique ici.
const FREESOUND_API_KEY =
  process.env.FREESOUND_API_KEY || "Xl3wwGvW5fEDtMlbKH9SQ97wbwCSlX0MPiQFoJWZ";

const SEARCH_URL = "https://freesound.org/apiv2/search/text/";

export default async function handler(req, res) {
  try {
    const params = new URLSearchParams({
      query: "kiss",
      filter: "duration:[0.2 TO 3]",
      fields: "id,name,username,url,previews,license",
      page_size: "50",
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

    // Choisit un son au hasard pour varier les bisous.
    const sound = results[Math.floor(Math.random() * results.length)];
    const preview =
      sound.previews["preview-hq-mp3"] || sound.previews["preview-lq-mp3"];

    // Cache court côté CDN pour rester gentil avec le quota Freesound.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60");
    res.status(200).json({
      preview,
      name: sound.name,
      username: sound.username,
      url: sound.url,
      license: sound.license,
    });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur", detail: String(err) });
  }
}
