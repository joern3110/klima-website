'use strict';
// Menü auf dem Handy
(function () {
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  if (!btn || !menu) return;
  function set(open) { btn.setAttribute('aria-expanded', String(open)); menu.classList.toggle('open', open); }
  btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();

// Anfrageformular: baut eine E-Mail im eigenen Mailprogramm – es werden keine Daten an einen Server geschickt
(function () {
  var form = document.getElementById('anfrage');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (n) { return (form.elements[n].value || '').trim(); };
    var err = form.querySelector('.form-error');
    if (!v('name') || (!v('telefon') && !v('email'))) { err.hidden = false; form.elements[v('name') ? 'telefon' : 'name'].focus(); return; }
    err.hidden = true;
    var to = form.getAttribute('data-mail');
    var body = [
      'Name: ' + v('name'),
      v('telefon') && 'Telefon: ' + v('telefon'),
      v('email') && 'E-Mail: ' + v('email'),
      v('ort') && 'PLZ / Ort: ' + v('ort'),
      'Anliegen: ' + v('thema'),
      v('nachricht') && '\n' + v('nachricht'),
    ].filter(Boolean).join('\n');
    var subject = 'Anfrage über die Website: ' + v('thema');
    window.location.href = 'mailto:' + encodeURIComponent(to).replace('%40', '@') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });
})();
