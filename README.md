# HISU — Paisa ka Pooraa Hisaab

Offline-first personal finance app for India. 39 calculators, portfolio, budget, bills,
goals, loans, net worth, 47 Learn articles with quizzes. No login, no server, no ads.

## Repo structure

```
hisu/
├── content/                 SOURCE OF TRUTH for everything readable
│   ├── articles/
│   │   └── <article-id>/
│   │       ├── article.json
│   │       └── quiz.json     (optional)
│   ├── categories.json
│   ├── glossary.json
│   ├── paths.json
│   ├── notices.json
│   ├── rates.json
│   └── affiliate.json
├── src/                     the app (edit code here)
│   ├── index.html
│   ├── js/{core,engine,ui,calc,data}
│   ├── css/
│   ├── assets/
│   ├── data/*.json          GENERATED — do not edit
│   ├── sw.js
│   └── manifest.webmanifest
├── scripts/
│   ├── build-content.mjs    content/ -> src/data + bundled-content.js + dist/
│   └── verify.mjs           pre-ship checks
└── dist/                    GENERATED — not in git (see .gitignore)
    ├── app/                 what ships in the app (Capacitor webDir)
    └── data/                what goes to GitHub Pages (live content)
```

`scripts/archive/` holds the one-time migration scripts (already run).

## Add or edit an article

1. Create `content/articles/<id>/article.json` (copy an existing one)
2. Optional: `content/articles/<id>/quiz.json`
3. `node scripts/build-content.mjs`
4. `node scripts/verify.mjs`
5. Commit + push

The build writes:
- `src/data/*.json` — fetched live by the app (GitHub Pages)
- `src/js/data/bundled-content.js` — offline fallback inside the app
- `dist/app`, `dist/data` — deployable copies

## Ship the app

```bash
node scripts/build-content.mjs
node scripts/verify.mjs
# Capacitor: npx cap copy android && ./gradlew bundleRelease
```

`dist/app` is the Capacitor `webDir`.

## Publish live content (no app release)

Upload `dist/data/*.json` to GitHub Pages (or point the app at any HTTPS host).
The app fetches it on open, caches it, and falls back to the bundled copy offline.

## Update government rates

Edit `content/rates.json` -> `node scripts/build-content.mjs` -> push.
Notices: `content/notices.json`. Partner offers: `content/affiliate.json`.

## Checks before shipping

```bash
node scripts/verify.mjs
```

Verifies JS syntax, that every file referenced in `index.html` exists, and that the
service worker cache list matches the files present.
