'use strict';
/*
 * Mini-Baukasten: setzt Firmendaten aus site.json und wiederkehrende Teile (Kopf, Fuß) in die Seiten ein
 * und legt das fertige Ergebnis in dist/. Start: node build.js
 *   {{firma.name}}    Text (Platzhalter in [Klammern] werden gelb markiert)
 *   {{raw firma.x}}   Text ohne Markierung (für Attribute, Titel)
 *   {{> kopf}}        Teil aus src/partials/kopf.html
 */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const out = path.join(root, 'dist');
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.json'), 'utf8'));
const f = site.firma;

const isTodo = (v) => /^\[.*\]$/.test(String(v || '').trim());
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const digits = (t) => String(t).replace(/[^\d+]/g, '').replace(/^0/, '+49');

// Abgeleitete Werte
site.link = {
  tel: isTodo(f.telefon) ? '#kontakt' : `tel:${digits(f.telefon)}`,
  mail: isTodo(f.email) ? '#kontakt' : `mailto:${f.email}`,
};
site.jahr = String(new Date().getFullYear());
site.robots = site.seite.entwurf ? '<meta name="robots" content="noindex, nofollow">' : '';
site.entwurf_hinweis = site.seite.entwurf
  ? '<div class="draft-bar">Vorschau – diese Seite ist noch nicht veröffentlicht. Gelb markierte Angaben werden noch ergänzt.</div>'
  : '';

const lookup = (key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), site);
const HTML_KEYS = new Set(['robots', 'entwurf_hinweis']);

function render(tpl, depth = 0) {
  if (depth > 5) throw new Error('Teile verschachteln sich zu tief');
  return tpl
    .replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (m, name) => render(fs.readFileSync(path.join(root, 'src/partials', `${name}.html`), 'utf8'), depth + 1))
    .replace(/\{\{\s*(raw\s+)?([\w.]+)\s*\}\}/g, (m, raw, key) => {
      const v = lookup(key);
      if (v === undefined) throw new Error(`Unbekannter Platzhalter {{${key}}}`);
      if (HTML_KEYS.has(key)) return v;
      if (raw) return esc(isTodo(v) ? String(v).slice(1, -1) : v);
      return isTodo(v) ? `<span class="todo">${esc(v)}</span>` : esc(v);
    });
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name); const b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}

fs.rmSync(out, { recursive: true, force: true });
copyDir(path.join(root, 'src/assets'), path.join(out, 'assets'));
for (const file of fs.readdirSync(path.join(root, 'src/pages'))) {
  const tpl = fs.readFileSync(path.join(root, 'src/pages', file), 'utf8');
  fs.writeFileSync(path.join(out, file), render(tpl));
}
fs.writeFileSync(path.join(out, 'robots.txt'), site.seite.entwurf ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n${site.seite.url ? `Sitemap: ${site.seite.url.replace(/\/$/, '')}/sitemap.xml\n` : ''}`);
if (!site.seite.entwurf && site.seite.url) {
  const base = site.seite.url.replace(/\/$/, '');
  const urls = ['/', '/impressum.html', '/datenschutz.html'].map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n');
  fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
fs.writeFileSync(path.join(out, '.nojekyll'), '');
const todos = JSON.stringify(site.firma).match(/"\[[^\]]*\]"/g) || [];
console.log(`Fertig: dist/ (${fs.readdirSync(out).length} Dateien)${todos.length ? ` – noch ${todos.length} Platzhalter offen` : ''}`);
