/* js/core/app-info.js — single source for version, build and date shown in the app */
window.FHAppInfo = {
  name: 'HISU',
  version: '1.0',
  build: 8,
  updatedOn: '2026-12-13',
  get tools() { return (window.FHRegistry || []).length; },
  get articles() { return (window.FHLearnContent && window.FHLearnContent.articles || []).length; },
  line(extra) {
    const d = new Date(this.updatedOn + 'T00:00:00');
    const nice = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    return [this.name + ' ' + this.version, 'build ' + this.build, this.tools + ' tools', nice].join(' · ') + (extra || '');
  }
};
