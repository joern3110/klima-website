'use strict';
/* Kundenportal: lädt die verschlüsselte Vertragsdatei und entschlüsselt sie nur im Browser. */
(function () {
  var C = window.PortalCrypto;
  var form = document.getElementById('login-form');
  if (!form || !C) return;
  var loginBox = document.getElementById('login');
  var dash = document.getElementById('dash');
  var errBox = form.querySelector('.form-error');
  var btn = form.querySelector('button[type=submit]');
  var label = btn.querySelector('.btn-label');
  var fails = 0; var idleTimer = null; var data = null;
  var subtle = window.crypto && window.crypto.subtle;

  function showError(msg) { errBox.textContent = msg; errBox.hidden = false; }
  function busy(on) { btn.disabled = on; label.textContent = on ? 'Wird entschlüsselt …' : 'Anmelden'; }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  if (!subtle) {
    showError('Ihr Browser unterstützt die nötige Verschlüsselung nicht. Bitte nutzen Sie einen aktuellen Browser.');
    btn.disabled = true; return;
  }

  // Zugangscode anzeigen/verbergen
  var pw = form.elements.code; var toggle = form.querySelector('.pw-toggle');
  toggle.addEventListener('click', function () {
    var show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    toggle.textContent = show ? 'Verbergen' : 'Anzeigen';
    toggle.setAttribute('aria-label', show ? 'Zugangscode verbergen' : 'Zugangscode anzeigen');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errBox.hidden = true;
    var id = form.elements.kundennummer.value; var code = form.elements.code.value;
    if (!C.normId(id) || C.normCode(code).length < 16) { showError('Bitte Kundennummer und den vollständigen Zugangscode eingeben.'); return; }
    busy(true);
    var name;
    // Nach Fehlversuchen etwas warten lassen (bremst Durchprobieren zusätzlich aus)
    sleep(Math.min(fails * 1000, 8000)).then(function () { return C.idHash(subtle, id); }).then(function (h) {
      name = h;
      return fetch('portal-data/' + h + '.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; });
    }).then(function (box) {
      if (!box) throw new Error('auth');
      return C.open(subtle, name, code, box).catch(function () { throw new Error('auth'); });
    }).then(function (d) {
      fails = 0; data = d; form.reset(); render(d);
    }).catch(function (err) {
      fails += 1;
      showError(err && err.message === 'auth'
        ? 'Kundennummer oder Zugangscode stimmen nicht. Bitte prüfen Sie Ihre Eingabe.'
        : 'Das Portal ist gerade nicht erreichbar. Bitte versuchen Sie es später erneut.');
    }).then(function () { busy(false); });
  });

  /* ---------- Anzeige ---------- */
  var MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function fmt(v, how) {
    if (!v) return '–';
    var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(v);
    if (m && how === 'monat') return (m[3] ? Number(m[3]) + '. ' : '') + MONATE[Number(m[2]) - 1] + ' ' + m[1];
    if (m && how === 'datum') return m[3] ? m[3] + '.' + m[2] + '.' + m[1] : MONATE[Number(m[2]) - 1] + ' ' + m[1];
    return String(v);
  }
  function get(obj, key) { return key.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  function render(d) {
    dash.querySelectorAll('[data-f]').forEach(function (n) { n.textContent = fmt(get(d, n.getAttribute('data-f')), n.getAttribute('data-fmt')); });
    var status = String(get(d, 'vertrag.status') || '');
    var badge = dash.querySelector('.badge');
    badge.className = 'badge ' + (status === 'aktiv' ? 'badge-ok' : 'badge-off');

    var ul = document.getElementById('leistungen'); ul.textContent = '';
    (get(d, 'vertrag.leistungen') || []).forEach(function (l) { ul.appendChild(el('li', null, l)); });

    var units = document.getElementById('anlagen'); units.textContent = '';
    var tpl = document.getElementById('unit-tpl');
    (d.anlagen || []).forEach(function (a) {
      var n = tpl.content.firstElementChild.cloneNode(true);
      n.querySelectorAll('[data-k]').forEach(function (f) { f.textContent = a[f.getAttribute('data-k')] || '–'; });
      units.appendChild(n);
    });
    if (!units.children.length) units.appendChild(el('p', 'muted', 'Keine Anlagen hinterlegt.'));

    var ol = document.getElementById('historie'); ol.textContent = '';
    (d.historie || []).forEach(function (h) {
      var li = el('li');
      li.appendChild(el('span', 'tl-date', fmt(h.datum, 'datum')));
      li.appendChild(el('strong', null, h.art || ''));
      if (h.notiz) li.appendChild(el('p', 'muted', h.notiz));
      ol.appendChild(li);
    });
    if (!ol.children.length) ol.appendChild(el('li', 'muted', 'Noch keine Einsätze.'));

    // Terminanfrage per E-Mail, mit Vertrags- und Kundennummer vorausgefüllt
    var to = document.querySelector('.mail-target').getAttribute('data-mail');
    var subject = 'Wartungstermin – Vertrag ' + (get(d, 'vertrag.nummer') || '');
    var body = 'Guten Tag,\n\nich möchte einen Termin für die Wartung vereinbaren.\n\nKundennummer: ' + (get(d, 'kunde.kundennummer') || '') +
      '\nVertrag: ' + (get(d, 'vertrag.nummer') || '') + '\nWunschtermin(e): \n\nViele Grüße\n' + (get(d, 'kunde.name') || '');
    document.getElementById('termin-btn').href = 'mailto:' + encodeURIComponent(to).replace('%40', '@') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);

    loginBox.hidden = true; dash.hidden = false;
    window.scrollTo(0, 0);
    dash.querySelector('h1').setAttribute('tabindex', '-1'); dash.querySelector('h1').focus();
    armIdle();
  }

  function logout(msg) {
    data = null; dash.hidden = true; loginBox.hidden = false;
    dash.querySelectorAll('[data-f]').forEach(function (n) { n.textContent = ''; });
    ['leistungen', 'anlagen', 'historie'].forEach(function (id) { document.getElementById(id).textContent = ''; });
    clearTimeout(idleTimer);
    if (msg) showError(msg); else errBox.hidden = true;
    form.elements.kundennummer.focus();
  }
  document.getElementById('logout').addEventListener('click', function () { logout(); });

  function armIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { if (data) logout('Sie wurden nach 15 Minuten ohne Aktivität abgemeldet.'); }, 15 * 60 * 1000);
  }
  ['click', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { if (data) armIdle(); }, { passive: true }); });
  // Beim Wegnavigieren/Zurück aus dem Cache nichts stehen lassen
  window.addEventListener('pagehide', function () { if (data) logout(); });
})();
