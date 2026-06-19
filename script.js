const btn = document.getElementById("kissBtn");
const player = document.getElementById("player");
const status = document.getElementById("status");
const credit = document.getElementById("credit");

let loading = false;

btn.addEventListener("click", async () => {
  if (loading) return;
  loading = true;
  status.textContent = "Recherche d'un bisou…";
  credit.innerHTML = "";

  try {
    // Appelle la fonction serverless, qui garde la clé Freesound côté serveur.
    const res = await fetch("/api/kiss");
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();

    player.src = data.preview;
    await player.play();

    btn.classList.remove("playing");
    // force le redéclenchement de l'animation
    void btn.offsetWidth;
    btn.classList.add("playing");

    status.textContent = "💋 Muah !";
    if (data.name && data.url) {
      credit.innerHTML =
        `« ${data.name} » par ${data.username || "?"} — ` +
        `<a href="${data.url}" target="_blank" rel="noopener">Freesound</a>`;
    }
  } catch (err) {
    console.error(err);
    status.textContent = "Oups, impossible de jouer le bisou 😬";
  } finally {
    loading = false;
  }
});
