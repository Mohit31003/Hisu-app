# HISU — Paisa ka Pooraa Hisaab

Offline-first personal finance app for India. Calculators, portfolio, budget, bills,
goals, loans, net worth, Learn lessons with quizzes and a blog. No login, no server, no ads.

## Repo structure

```
hisu/
├── content/                 SOURCE OF TRUTH for everything readable
│   ├── lessons/
│   │   └── <lesson-id>/
│   │       ├── article.json
│   │       └── quiz.json     (optional)
│   ├── blog/
│   │   ├── posts.json
│   │   └── media/            (cover images)
│   ├── govtrates.json        government scheme rates
│   ├── bankrates.json        bank FD + savings rates
│   ├── keydates.json         tax deadlines
│   ├── categories.json
│   ├── glossary.json
│   ├── paths.json
│   └── notices.json
├── src/                     the app (edit code here)
│   ├── index.html
│   ├── js/{core,engine,ui,calc,data}
│   ├── css/
│   ├── assets/
│   ├── data/*.json          GENERATED — do not edit
│   ├── sw.js
│   └── manifest.webmanifest
├── admin.html               content admin (publishes to content/ via GitHub API)
├── privacy.html             public privacy policy page (Play Store URL)
├── scripts/
│   ├── build-content.mjs    content/ -> src/data + bundled-content.js + dist/
│   ├── gen-sw.mjs           service worker cache list
│   ├── patch-android.mjs    native cache clear on start
│   ├── patch-release.mjs    version, targetSdk, signing config
│   └── verify.mjs           pre-ship checks
├── .github/workflows/
│   ├── android.yml          demo APK (manual)
│   ├── android-release.yml  signed AAB for Play Store (manual)
│   └── content-sync.yml     rebuild data on content change
└── dist/                    GENERATED — not in git
    ├── app/                 what ships in the app (Capacitor webDir)
    └── data/                what goes to GitHub Pages (live content)
```

## Add or edit a lesson

1. Create `content/lessons/<id>/article.json` (copy an existing one) — or use the admin panel
2. Optional: `content/lessons/<id>/quiz.json`
3. `node scripts/build-content.mjs`
4. `node scripts/verify.mjs`
5. Commit + push

The build writes:
- `src/data/*.json` — fetched live by the app (GitHub Pages)
- `src/js/data/bundled-content.js` — offline fallback inside the app
- `dist/app`, `dist/data` — deployable copies

## Edit rates and other content

Use `admin.html` (Settings → System → GitHub token), or edit by hand:

| File | What |
|---|---|
| `content/govtrates.json` | PPF, SSY, SCSS, NSC, KVP, MIS rates |
| `content/bankrates.json` | bank FD rates, special tenures, savings rate |
| `content/keydates.json` | tax deadlines |
| `content/blog/posts.json` | blog posts |
| `content/notices.json` | bell notices |

Then `node scripts/build-content.mjs` → `node scripts/verify.mjs` → push.

## Ship the app

```bash
node scripts/build-content.mjs
node scripts/verify.mjs
```

`dist/app` is the Capacitor `webDir`.

- **Demo APK**: Actions → *Build demo APK* → Run workflow
- **Play Store AAB**: Actions → *Build release AAB* → Run workflow
  (needs secrets: `HISU_KEYSTORE_BASE64`, `HISU_KEYSTORE_PASSWORD`, `HISU_KEY_ALIAS`, `HISU_KEY_PASSWORD`)

App id: `com.fixbitstudio.hisu`

## Checks before shipping

```bash
node scripts/verify.mjs
```

Verifies JS syntax, that every file referenced in `index.html` exists, and that the
service worker cache list matches the files present.
