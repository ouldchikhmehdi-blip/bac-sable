# bac-sable — 💋 Bisou Sonore

Petit site web qui joue un **son de bisou aléatoire** récupéré via l'[API Freesound](https://freesound.org/docs/api/),
au travers d'une **fonction serverless** qui garde la clé API côté serveur.

## Structure

```
.
├── index.html        # page web
├── style.css         # styles
├── script.js         # appelle /api/kiss et joue le son
├── api/kiss.js       # fonction serverless (Vercel) → API Freesound
├── vercel.json       # config Vercel
└── package.json
```

## Comment ça marche

1. Le navigateur appelle la fonction serverless `/api/kiss`.
2. La fonction interroge l'API Freesound (`search/text?query=kiss`), choisit un
   son au hasard et renvoie l'URL d'un aperçu MP3 + le crédit de l'auteur.
3. Le navigateur joue le son. La clé API n'est **jamais** exposée au client.

## Déploiement (Vercel)

```bash
npm i -g vercel
vercel            # déploie
```

Configure la clé dans **Settings → Environment Variables** :

```
FREESOUND_API_KEY = <ta clé Freesound>
```

En local : `cp .env.example .env` puis `vercel dev`.

## ⚠️ Sécurité de la clé

Une clé Freesound a été incluse comme repli dans `api/kiss.js` pour que la démo
fonctionne immédiatement. Comme ce dépôt est public, **régénère cette clé**
sur https://freesound.org/apiv2/apply/ et utilise la variable d'environnement
`FREESOUND_API_KEY` à la place.
