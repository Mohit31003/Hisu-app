/* js/ui/ui-articles.js — Guides & deals articles (Home cards, list, detail) */
window.FHUIArticles = (() => {
  const BACK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`;
  const BOOKMARK = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12v17l-6-4-6 4z"/></svg>`;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function all() {
    const d = window.FHPicks || { items: [] };
    return (d.items || [])
      .filter((x) => x && x.status !== 'draft' && x.status !== 'scheduled')
      .sort((a, b) => String(b.publishedOn || '').localeCompare(String(a.publishedOn || '')));
  }

  function savedIds() {
    try { return JSON.parse(localStorage.getItem('fh_saved_articles') || '[]') || []; } catch (e) { return []; }
  }
  function isSaved(id) { return savedIds().indexOf(id) !== -1; }
  function toggleSaved(id) {
    const list = savedIds();
    const i = list.indexOf(id);
    if (i === -1) list.push(id); else list.splice(i, 1);
    try { localStorage.setItem('fh_saved_articles', JSON.stringify(list)); } catch (e) {}
    return i === -1;
  }

  // cover: image ho to image, warna emoji + tint gradient
  function cover(a, cls) {
    if (a.cover) return `<div class="${cls}" style="background-image:url('${esc(a.cover)}')"></div>`;
    const tint = a.coverTint || '#2563eb';
    return `<div class="${cls} art-cover-emoji" style="background:linear-gradient(135deg, ${tint}22, ${tint}44);">
      <span>${esc(a.coverEmoji || '📄')}</span>
    </div>`;
  }

  function bigCard(a, idx) {
    return `
      <button type="button" class="art-big" data-art="${idx}">
        ${cover(a, 'art-big-cover')}
        <div class="art-big-body">
          <span class="art-tag">${esc(a.tag || 'GUIDE')}</span>
          <div class="art-big-title">${esc(a.title)}</div>
          <div class="art-meta">${esc(a.author || 'HISU Team')} · ${esc(a.readMinutes || 4)} min read</div>
        </div>
      </button>`;
  }

  function smallCard(a, idx) {
    return `
      <button type="button" class="art-small" data-art="${idx}">
        ${cover(a, 'art-small-cover')}
        <div class="art-small-body">
          <span class="art-tag sm">${esc(a.tag || 'GUIDE')}</span>
          <div class="art-small-title">${esc(a.title)}</div>
          <div class="art-meta">${esc(a.author || 'HISU Team')} · ${esc(a.readMinutes || 4)} min</div>
        </div>
        ${isSaved(a.id) ? '<span class="art-saved-dot" aria-label="Saved">' + BOOKMARK + '</span>' : ''}
      </button>`;
  }

  // Home section: 1 big + 3 small
  function homeSection(limit) {
    const list = all();
    if (!list.length) return '';
    const n = limit || 4;
    const show = list.slice(0, n);
    const [first, ...rest] = show;
    return `
      <div class="home-section-head">
        <span class="home-section-title">Blog</span>
        <button type="button" class="home-section-link" id="artSeeAll">See all</button>
      </div>
      ${bigCard(first, 0)}
      <div class="art-small-list">
        ${rest.map((a, i) => smallCard(a, i + 1)).join('')}
      </div>`;
  }

  // full list screen
  function list(container, opts) {
    const { onBack, onOpen } = opts || {};
    const items = all();
    const tags = ['ALL'].concat([...new Set(items.map((a) => a.tag).filter(Boolean))]);
    let activeTag = 'ALL';
    let shown = 20;

    function paint() {
      const filtered = items.filter((a) => activeTag === 'ALL' || a.tag === activeTag);
      const slice = filtered.slice(0, shown);
      container.innerHTML = `
        <div class="calc-card">
          <div class="calc-header">
            <div class="calc-title-group">
              <button type="button" id="artBack" class="back-btn" aria-label="Back">${BACK}</button>
              <h2 class="calc-title">Blog</h2>
            </div>
          </div>
          <div class="art-chips">
            ${tags.map((t) => `<button type="button" class="art-chip ${t === activeTag ? 'on' : ''}" data-tag="${esc(t)}">${esc(t === 'ALL' ? 'All' : t)}</button>`).join('')}
          </div>
          <div class="art-list">
            ${slice.map((a) => smallCard(a, items.indexOf(a))).join('') || `<div class="nw-empty">No articles yet.</div>`}
          </div>
          ${filtered.length > shown ? '<button type="button" class="secondary-btn full-width" id="artMore" style="margin-top:10px;">Load more</button>' : ''}
        </div>`;

      container.querySelector('#artBack').addEventListener('click', onBack);
      container.querySelectorAll('[data-tag]').forEach((b) => b.addEventListener('click', () => {
        activeTag = b.dataset.tag;
        shown = 20;
        paint();
      }));
      container.querySelectorAll('[data-art]').forEach((b) => b.addEventListener('click', () => onOpen(items[Number(b.dataset.art)].id)));
      const more = container.querySelector('#artMore');
      if (more) more.addEventListener('click', () => { shown += 20; paint(); });
    }
    paint();
  }

  // detail page
  function page(container, opts) {
    const { id, onBack, onOpen, onNotify } = opts || {};
    const a = all().filter((x) => x.id === id)[0];
    if (!a) {
      container.innerHTML = '<div class="calc-card"><div class="nw-empty">Article not found.</div></div>';
      return;
    }

    let related = (a.related || [])
      .map((rid) => all().filter((x) => x.id === rid)[0])
      .filter(Boolean).slice(0, 2);
    // related khaali ho to baaki posts se bhar do (Read next hamesha dikhe)
    if (!related.length) {
      related = all().filter((x) => x.id !== a.id).slice(0, 2);
    }

    container.innerHTML = `
      <div class="calc-card art-page">
        <div class="art-topbar">
          <button type="button" id="artBack" class="back-btn" aria-label="Back">${BACK}</button>
          <div class="art-topbar-actions">
            <button type="button" id="artShare" class="art-icon-btn" aria-label="Share">↗</button>
            <button type="button" id="artSave" class="art-icon-btn ${isSaved(a.id) ? 'on' : ''}" aria-label="Save">${BOOKMARK}</button>
          </div>
        </div>

        ${cover(a, 'art-hero')}

        <div class="art-body">
          <span class="art-tag">${esc(a.tag || 'GUIDE')}</span>
          <h1 class="art-title">${esc(a.title)}</h1>
          <div class="art-meta">${esc(a.author || 'HISU Team')} ✓ · ${esc(a.readMinutes || 4)} min read · ${esc(a.publishedOn || '')}</div>

          <p class="art-intro">${esc(a.intro || '')}</p>

          ${(a.sections || []).map((s) => `
            <h2 class="art-h2">${esc(s.h)}</h2>
            <p class="art-p">${esc(s.p)}</p>
            ${s.link && s.link.url ? `<a class="art-link" href="${esc(s.link.url)}" target="_blank" rel="noopener">${esc(s.link.label || 'Read more')} →</a>` : ''}
            ${Array.isArray(s.links) && s.links.length ? `<div class="art-links">${s.links.map((l) => `<a class="art-link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label || l.url)} →</a>`).join('')}</div>` : ''}
          `).join('')}

          ${a.takeaway ? `<div class="art-takeaway"><strong>Key takeaway</strong><span>${esc(a.takeaway)}</span></div>` : ''}

          ${a.cta && a.cta.label ? `
            <div class="art-cta">
              ${a.cta.partner ? '<span class="art-partner">Partner</span>' : ''}
              <button type="button" class="art-cta-btn" id="artCta">${esc(a.cta.label)} ›</button>
              ${a.cta.partner ? '<div class="art-disclosure">HISU may earn a commission if you open a product through this link. It does not change what you pay.</div>' : ''}
            </div>` : ''}

          ${Array.isArray(a.links) && a.links.length ? `
            <div class="art-links-box">
              <div class="art-links-title">Useful links</div>
              ${a.links.map((l) => `<a class="art-link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label || l.url)} →</a>`).join('')}
            </div>` : ''}

          ${related.length ? `
            <div class="art-related-title">Read next</div>
            ${related.map((r) => smallCard(r, all().indexOf(r))).join('')}
          ` : ''}
        </div>
      </div>

      <div class="art-sticky">
        <button type="button" class="art-sticky-btn" id="artShare2">Share</button>
        <button type="button" class="art-sticky-btn primary" id="artSave2">${isSaved(a.id) ? 'Saved' : 'Save'}</button>
      </div>`;

    container.querySelector('#artBack').addEventListener('click', onBack);

    const doSave = () => {
      const nowSaved = toggleSaved(a.id);
      ['#artSave', '#artSave2'].forEach((sel) => {
        const el = container.querySelector(sel);
        if (!el) return;
        el.classList.toggle('on', nowSaved);
        if (sel === '#artSave2') el.textContent = nowSaved ? 'Saved' : 'Save';
      });
      if (typeof onNotify === 'function') onNotify(nowSaved ? 'Saved to your list' : 'Removed from saved');
    };
    container.querySelector('#artSave').addEventListener('click', doSave);
    container.querySelector('#artSave2').addEventListener('click', doSave);

    const doShare = async () => {
      const text = a.title + ' — HISU';
      if (window.FHSaveFile) {
        const r = await window.FHSaveFile.shareText(text, a.title);
        if (typeof onNotify === 'function') {
          if (r && r.ok) onNotify(r.where === 'clipboard' ? 'Copied — paste it to share' : 'Shared');
          else if (!(r && r.cancelled)) onNotify('Could not share');
        }
      }
    };
    container.querySelector('#artShare').addEventListener('click', doShare);
    container.querySelector('#artShare2').addEventListener('click', doShare);

    const cta = container.querySelector('#artCta');
    if (cta) cta.addEventListener('click', () => {
      if (a.cta && a.cta.url) {
        try { window.open(a.cta.url, '_blank', 'noopener'); } catch (e) { window.location.href = a.cta.url; }
      } else if (typeof onNotify === 'function') {
        onNotify('Link coming soon');
      }
    });

    container.querySelectorAll('[data-art]').forEach((b) => b.addEventListener('click', () => {
      onOpen(all()[Number(b.dataset.art)].id);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }));

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  return { homeSection, list, page, all, isSaved, toggleSaved };
})();
