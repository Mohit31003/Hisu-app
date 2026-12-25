/* js/core/app-info.js — single source for app name, version and build */
window.FHAppInfo = {
  name: 'HISU',
  studio: 'Fixbit Studio',
  version: '1.0',
  build: 51,
  updatedOn: '2026-12-24',
  get tools() { return (window.FHRegistry || []).length; },
  get articles() { return (window.FHLearnContent && window.FHLearnContent.articles || []).length; },
  // app me dikhne wali line
  line() {
    return this.name + ' by ' + this.studio;
  },
  // technical detail (about screen ke liye)
  detail() {
    const d = new Date(this.updatedOn + 'T00:00:00');
    const nice = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    return ['build ' + this.build, this.tools + ' tools', nice].join(' · ');
  }
};
