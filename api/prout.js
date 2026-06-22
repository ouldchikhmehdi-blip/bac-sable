// Fonction serverless (Vercel) : interroge l'API Freesound et renvoie
// l'aperçu MP3 du PROUT le mieux noté. La clé reste côté serveur.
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

    const params = new URLSearchParams({
      query: "fart",
      filter: "duration:[0.3 TO 4]",
      fields: "id,name,username,url,previews,license,avg_rating,num_ratings",
      sort: "rating_desc", // les mieux notés d'abord
      page_size: "30",
      token: FREESOUND_API_KEY,
    });

    const apiRes = await fetch(`${SEARCH_URL}?${params.toString()}`);
    if (!apiRes.ok) {
      const body = await apiRes.text();
      res
        .status(502)
        .json({ error: "Freesound API error", status: apiRes.status, body });
      return;
    }

    const data = await apiRes.json();
    const results = (data.results || []).filter((r) => r.previews);
    if (results.length === 0) {
      res.status(404).json({ error: "Aucun prout trouvé" });
      return;
    }

    // Meilleure note d'abord ; à note égale, celui qui a le plus de votes
    // (un 5/5 avec une seule note n'est pas fiable).
    results.sort(
      (a, b) =>
        (b.avg_rating || 0) - (a.avg_rating || 0) ||
        (b.num_ratings || 0) - (a.num_ratings || 0)
    );

    const sound = results[0];
    const preview =
      sound.previews["preview-hq-mp3"] || sound.previews["preview-lq-mp3"];

    // Cache long côté CDN : le prout le mieux noté change rarement.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
    res.status(200).json({
      preview,
      name: sound.name,
      username: sound.username,
      url: sound.url,
      license: sound.license,
      avg_rating: sound.avg_rating,
      num_ratings: sound.num_ratings,
    });
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur", detail: String(err) });
  }
}
