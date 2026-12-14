# HISU — Paisa ka Pooraa Hisaab

Offline-first personal finance app. No login, no server, no tracking — everything stays on the phone.

## Run locally

```bash
cd "Vercel Public File"
python3 -m http.server 8080
# open http://localhost:8080
```

Service worker cache badalne par browser me purani files reh sakti hain:
DevTools → Application → Service Workers → Unregister, phir hard reload.

## Structure

```
Vercel Public File/
├── index.html              app shell + script order
├── sw.js                   service worker (cache list auto-verified)
├── manifest.webmanifest    PWA manifest
├── rates.json              government rates (editable, no build needed)
├── assets/                 icons + splash + feature graphic
├── css/
│   ├── tokens.css          colours, radii
│   ├── layout.css          app layout + components
│   └── calculator.css      calculator-specific styles
├── scripts/
│   └── verify.mjs          pre-deploy checks (run this before shipping)
└── js/
    ├── app.js              router + bootstrap
    ├── core/               registry, storage, rates, charts, market, manifest
    ├── engine/             instruments, loans, goals, networth, budget, reminders, coach, compare
    ├── data/               content (articles), glossary, instrument types, notices, bundled rates
    ├── calc/               one file per calculator (39)
    └── ui/                 one file per screen (ui-*.js)
```

## Add a new calculator

1. Create `js/calc/<id>.js` with `window.FHRegisterTool({ id, name, category, fields, calc })`
2. Add the id to `js/core/calc-manifest.js`
3. Add the path to the `ASSETS` list in `sw.js`
4. Run `node scripts/verify.mjs`

## Update government rates

Edit `rates.json` (root). No rebuild needed — the app fetches it and falls back to
`js/data/rates.bundled.js` when offline.

## Update in-app notices (bell icon)

Edit `js/data/notices.js`. Each notice needs `id`, `kind`, `title`, `body`, `date`.

## Before shipping

```bash
node scripts/verify.mjs
```

It checks syntax of every JS file, that every file referenced in `index.html` exists,
and that `sw.js` caches exactly the files present.
