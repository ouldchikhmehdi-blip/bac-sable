const heartsEl = document.getElementById("hearts");
const player = document.getElementById("player");
const statusEl = document.getElementById("status");
const credit = document.getElementById("credit");
const counterEl = document.getElementById("counter");
const portrait = document.querySelector(".portrait");

// Un cœur de couleur différente par bisou.
const HEART_EMOJIS = ["❤️", "🧡", "💛", "💚", "💙", "💜", "🩷", "🖤"];
const NB_HEARTS = 6;

let sounds = []; // un son distinct assigné à chaque cœur

// Compteur PARTAGÉ entre tous les visiteurs (stocké côté serveur via /api/count).
let clickCount = 0;
renderCounter();
fetchCount(); // valeur partagée au chargement
// Mise à jour en direct : on resynchronise régulièrement pour voir aussi
// les clics faits par les autres visiteurs.
setInterval(fetchCount, 4000);

init();

// Lit la valeur partagée actuelle depuis le serveur.
async function fetchCount() {
  try {
    const res = await fetch("/api/count");
    if (!res.ok) return;
    const data = await res.json();
    if (typeof data.value === "number") {
      clickCount = data.value;
      renderCounter();
    }
  } catch (_) {
    /* hors-ligne : on garde l'affichage actuel */
  }
}

// Ajoute +1 au compteur partagé et met l'affichage à jour en direct.
async function bumpCounter() {
  clickCount++; // affichage optimiste immédiat
  renderCounter();
  try {
    const res = await fetch("/api/count", { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    if (typeof data.value === "number") {
      clickCount = data.value; // on cale sur la vraie valeur du serveur
      renderCounter();
    }
  } catch (_) {
    /* hors-ligne : le +1 optimiste reste affiché */
  }
}

function renderCounter() {
  counterEl.innerHTML = `Cœurs cliqués par tout le monde : <strong>${clickCount}</strong>`;
}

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

  // Cœur marron spécial : il fait un prout au lieu d'un bisou.
  const proutBtn = document.createElement("button");
  proutBtn.type = "button";
  proutBtn.className = "heart-btn";
  proutBtn.setAttribute("aria-label", "Prout");
  proutBtn.textContent = "🤎";
  proutBtn.addEventListener("click", () => playProut(proutBtn));
  heartsEl.appendChild(proutBtn);
}

async function playKiss(btn, index) {
  bumpCounter();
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

// Bruit de prout synthétisé avec le Web Audio API (aucun fichier requis).
let audioCtx;

function playProut(btn) {
  bumpCounter();
  credit.innerHTML = "";

  try {
    audioCtx =
      audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtx;
    if (ctx.state === "suspended") ctx.resume();

    const now = ctx.currentTime;
    const dur = 0.55;

    // Oscillateur grave qui descend en fréquence : le "pfffrt".
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + dur);

    // Vibrato rapide pour le côté flatulent.
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(20, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(40, now);
    lfo.connect(lfoGain).connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.6, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur);
    lfo.stop(now + dur);
  } catch (err) {
    console.error(err);
  }

  // Mêmes animations que pour un bisou.
  document
    .querySelectorAll(".heart-btn.playing")
    .forEach((b) => b.classList.remove("playing"));
  void btn.offsetWidth; // force le redéclenchement de l'animation
  btn.classList.add("playing");

  statusEl.textContent = "💨 Prout !";
}
