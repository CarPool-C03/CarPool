# Frontend

Applicazione web React con Fluent UI (responsive), che comunica con il backend tramite le
API REST.

Stack: React, Vite, Fluent UI (`@fluentui/react-components`), React Router;
test con Vitest e Testing Library. Script: `dev`, `build`, `lint`, `test`,
`format`. La CI esegue qui `npm ci`, `npm run lint`, `npm test` e
`npm run build` a ogni pull request.

```
frontend/src/
├── main.jsx        # tema Fluent UI e router
├── App.jsx         # rotte (una pagina per percorso)
├── api/            # client REST e classi di errore
├── auth/           # contesto dell'utente autenticato
├── components/     # componenti riusabili (RottaProtetta, CampoModulo)
├── layout/         # intestazione e menu per ruolo
└── pages/          # pagine, con i test accanto (Home.jsx, Home.test.jsx)
```

In sviluppo le chiamate a `/api` vanno al backend tramite il proxy di Vite
(`vite.config.js`, variabile `VITE_BACKEND_URL`, predefinito `http://localhost:3000`).
Nella build di produzione `VITE_BACKEND_URL` è l'URL HTTPS dell'API e viene
usato dal client REST e dal caricamento della sessione. In sviluppo, se la
variabile non è impostata, le richieste restano relative e usano il proxy.

## Deploy Vercel

Il progetto Vercel usa questa cartella come Root Directory, con preset Vite:
`npm ci`, `npm run build`, output `dist`, Node.js 22.x. In beta
`VITE_BACKEND_URL` **non** si imposta (né in Production né in Preview): le
chiamate restano relative e `vercel.json` le inoltra al backend Render. Va
impostata solo se in futuro il frontend chiamerà l'API su un altro host (URL
HTTPS senza slash finale; è pubblica e non deve contenere segreti).

`vercel.json` ha due rewrite, applicate in ordine: la prima inoltra `/api/*` a
`https://carpool-api-qwe9.onrender.com/api/*`; la seconda è il fallback SPA: i
percorsi di React Router (`/login`, `/home`, `/verifica`, …) restituiscono
`index.html`, mentre `/api/*`, `/assets/*` e `/CARPOOL.png` non vengono
riscritti; un asset mancante resta 404 e non viene mascherato da `index.html`.

Dopo il deploy verificare `/`, `/login`, `/home`, `/registrazione` e `/verifica`
con accesso diretto, che gli asset JS/CSS rispondano 200 e che `/api/health`
risponda 200 dal dominio Vercel (proxy attivo).

## Regole

- Il frontend (InterfacciaUtenteSubsystem) chiama solo le API REST del backend:
  non accede mai al database né al provider e-mail.
- `UtenteProvider` chiama `GET /api/auth/me` con `fetch` diretto e
  `credentials: "include"`; 401/404 = visitatore. Le altre chiamate passano da
  `src/api/client.js`, che su 401 porta a `/login`. Le pagine non ancora
  implementate usano `pages/PaginaVuota.jsx`.
- Pagine, percorsi e menu seguono `docs/rad/mockup/README.md`; campi ed errori `docs/api/`;
  nei casi d'uso non si citano pulsanti o elementi di interfaccia.
- I test stanno accanto ai componenti (`*.test.jsx`) e il loro nome contiene
  l'identificativo del caso di test del TCS, quando ne deriva.
