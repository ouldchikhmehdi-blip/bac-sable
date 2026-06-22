const heartsEl = document.getElementById("hearts");
const player = document.getElementById("player");
const statusEl = document.getElementById("status");
const credit = document.getElementById("credit");
const portrait = document.querySelector(".portrait");

// Un cœur de couleur différente par bisou.
const HEART_EMOJIS = ["❤️", "🧡", "💛", "💚", "💙", "💜", "🩷", "🖤"];
const NB_HEARTS = 6;

let sounds = []; // un son distinct assigné à chaque cœur

init();

async function init() {
  statusEl.textContent = "Préparation des bisous…";
  try {
    const res = await fetch(`/api/kisses?count=${NB_HEARTS}`);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    sounds = data.sounds || [];
  } catch (err) {
    console.error(err);
    sounds = []; // on tombera sur le repli /api/kiss au clic
  }

  buildHearts(sounds.length || NB_HEARTS);
  statusEl.textContent = "Choisis un cœur 💋";
}

function buildHearts(n) {
  heartsEl.innerHTML = "";
  for (let i = 0; i < n; i++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "heart-btn";
    btn.dataset.index = String(i);
    btn.setAttribute("aria-label", `Bisou ${i + 1}`);
    btn.textContent = HEART_EMOJIS[i % HEART_EMOJIS.length];
    btn.addEventListener("click", () => playKiss(btn, i));
    heartsEl.appendChild(btn);
  }
}

async function playKiss(btn, index) {
  credit.innerHTML = "";
  try {
    let sound = sounds[index];

    // Repli : si aucun son n'a été préchargé pour ce cœur, on en demande un.
    if (!sound || !sound.preview) {
      statusEl.textContent = "Recherche d'un bisou…";
      const res = await fetch("/api/kiss");
      if (!res.ok) throw new Error("HTTP " + res.status);
      sound = await res.json();
    }

    player.src = sound.preview;
    await player.play();

    // Animations : retire l'état "playing" des autres cœurs puis relance.
    document
      .querySelectorAll(".heart-btn.playing")
      .forEach((b) => b.classList.remove("playing"));
    portrait.classList.remove("kissed");
    void btn.offsetWidth; // force le redéclenchement de l'animation
    btn.classList.add("playing");
    portrait.classList.add("kissed");

    statusEl.textContent = "💋 Muah !";
    if (sound.name && sound.url) {
      credit.innerHTML =
        `« ${sound.name} » par ${sound.username || "?"} — ` +
        `<a href="${sound.url}" target="_blank" rel="noopener">Freesound</a>`;
    }
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Oups, impossible de jouer ce bisou 😬";
  }
}
