/* sw.js */
const CACHE_NAME = 'hisu-cache-v69';

const ASSETS = [
  './',
  './affiliate.json',
  './assets/feature-graphic.png',
  './assets/icons/icon-144.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-48.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-72.png',
  './assets/icons/icon-96.png',
  './assets/icons/icon-maskable-192.png',
  './assets/icons/icon-maskable-512.png',
  './assets/splash.png',
  './css/calculator.css',
  './css/layout.css',
  './css/tokens.css',
  './data/articles.json',
  './data/bank-rates.json',
  './data/credit-cards.json',
  './data/glossary.json',
  './data/home-loans.json',
  './data/insurance.json',
  './data/news.json',
  './data/notices.json',
  './data/paths.json',
  './data/quizzes.json',
  './data/savings-accounts.json',
  './index.html',
  './js/app.js',
  './js/calc/advance-tax.js',
  './js/calc/cagr-xirr.js',
  './js/calc/capital-gains.js',
  './js/calc/child-education.js',
  './js/calc/ctc-inhand.js',
  './js/calc/emergency-fund.js',
  './js/calc/epf.js',
  './js/calc/eps-pension.js',
  './js/calc/fd.js',
  './js/calc/goal-planner.js',
  './js/calc/gratuity.js',
  './js/calc/gst.js',
  './js/calc/hra.js',
  './js/calc/income-tax.js',
  './js/calc/inflation.js',
  './js/calc/kvp.js',
  './js/calc/loan-comparison.js',
  './js/calc/loan-eligibility.js',
  './js/calc/loan-emi.js',
  './js/calc/lumpsum.js',
  './js/calc/net-worth.js',
  './js/calc/nps.js',
  './js/calc/nsc.js',
  './js/calc/post-office-mis.js',
  './js/calc/ppf.js',
  './js/calc/prepayment-savings.js',
  './js/calc/rd.js',
  './js/calc/rent-vs-buy.js',
  './js/calc/retirement.js',
  './js/calc/scss.js',
  './js/calc/simple-compound-interest.js',
  './js/calc/sip-inflation.js',
  './js/calc/sip.js',
  './js/calc/ssy.js',
  './js/calc/stepup-sip.js',
  './js/calc/swp.js',
  './js/calc/tax-80c-optimizer.js',
  './js/calc/tax-saver-fd.js',
  './js/calc/tds.js',
  './js/core/app-info.js',
  './js/core/calc-manifest.js',
  './js/core/charts.js',
  './js/core/content-sync.js',
  './js/core/formatters.js',
  './js/core/market.js',
  './js/core/notify.js',
  './js/core/rates.js',
  './js/core/registry.js',
  './js/core/save-file.js',
  './js/core/storage.js',
  './js/data/affiliate.js',
  './js/data/bundled-content.js',
  './js/data/instrument-types.js',
  './js/data/rates.bundled.js',
  './js/engine/achievements.js',
  './js/engine/bills.js',
  './js/engine/budget.js',
  './js/engine/compare.js',
  './js/engine/goals.js',
  './js/engine/insights.js',
  './js/engine/instruments.js',
  './js/engine/loans.js',
  './js/engine/networth.js',
  './js/engine/offers.js',
  './js/engine/quiz.js',
  './js/engine/reminders.js',
  './js/ui/ui-about-you.js',
  './js/ui/ui-about.js',
  './js/ui/ui-badge-toast.js',
  './js/ui/ui-bank-rates.js',
  './js/ui/ui-bills.js',
  './js/ui/ui-calculator.js',
  './js/ui/ui-compare.js',
  './js/ui/ui-drawer.js',
  './js/ui/ui-favourites.js',
  './js/ui/ui-glossary.js',
  './js/ui/ui-goals.js',
  './js/ui/ui-home.js',
  './js/ui/ui-instrument-form.js',
  './js/ui/ui-learn.js',
  './js/ui/ui-loans.js',
  './js/ui/ui-money.js',
  './js/ui/ui-networth.js',
  './js/ui/ui-news.js',
  './js/ui/ui-notice.js',
  './js/ui/ui-numbers-form.js',
  './js/ui/ui-offer.js',
  './js/ui/ui-onboard.js',
  './js/ui/ui-portfolio.js',
  './js/ui/ui-profile-edit.js',
  './js/ui/ui-quiz-hub.js',
  './js/ui/ui-rates.js',
  './js/ui/ui-reminders.js',
  './js/ui/ui-search.js',
  './js/ui/ui-settings.js',
  './js/ui/ui-tools-sheet.js',
  './manifest.webmanifest',
  './rates.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // rates.json ko kabhi cache nahi karna — warna purana rate dikhta rahega
  if (event.request.url.indexOf('rates.json') !== -1) return;
  // content JSON (data/*.json) hamesha network se — warna naya article nahi dikhta
  if (event.request.url.indexOf('/data/') !== -1) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (!res || res.status !== 200 || res.type !== 'basic') return res;
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});