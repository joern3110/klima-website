/*
 * Verschlüsselung fürs Kundenportal – läuft identisch im Browser und in Node (tools/vertrag.js).
 * AES-256-GCM, Schlüssel per PBKDF2-SHA-256 (600 000 Runden) aus dem Zugangscode.
 * Der Hash der Kundennummer ist Dateiname und zugleich „zusätzliche Daten“ der Verschlüsselung:
 * eine Datei lässt sich so nicht unbemerkt unter einer anderen Kundennummer unterschieben.
 */
(function (root) {
  'use strict';
  var ITER = 600000;
  var ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // ohne 0/O, 1/I/L – gut abzutippen
  var enc = new TextEncoder();
  var dec = new TextDecoder();

  function b64(bytes) {
    var s = ''; bytes = new Uint8Array(bytes);
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64'));
  }
  function unb64(str) {
    var s = (typeof atob === 'function' ? atob(str) : Buffer.from(str, 'base64').toString('binary'));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }

  function normId(id) { return String(id || '').toUpperCase().replace(/\s+/g, ''); }
  function normCode(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function prettyCode(code) { return normCode(code).replace(/(.{5})(?=.)/g, '$1-'); }

  function newCode(cryptoObj) {
    var out = '';
    while (out.length < 20) {
      var b = cryptoObj.getRandomValues(new Uint8Array(32));
      for (var i = 0; i < b.length && out.length < 20; i++) if (b[i] < 248) out += ALPHABET[b[i] % 31]; // ohne Verzerrung
    }
    return prettyCode(out);
  }

  function idHash(subtle, id) {
    return subtle.digest('SHA-256', enc.encode('klima-portal:v1:' + normId(id))).then(hex);
  }

  function deriveKey(subtle, code, salt) {
    return subtle.importKey('raw', enc.encode(normCode(code)), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: ITER }, base,
        { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }

  function seal(subtle, random, name, code, data) {
    var salt = random(16); var iv = random(12);
    return deriveKey(subtle, code, salt).then(function (key) {
      return subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode(name) }, key, enc.encode(JSON.stringify(data)));
    }).then(function (ct) {
      return { v: 1, alg: 'AES-256-GCM', kdf: 'PBKDF2-SHA-256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) };
    });
  }

  function open(subtle, name, code, box) {
    if (!box || box.v !== 1) return Promise.reject(new Error('format'));
    return deriveKey(subtle, code, unb64(box.salt)).then(function (key) {
      return subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv), additionalData: enc.encode(name) }, key, unb64(box.ct));
    }).then(function (pt) { return JSON.parse(dec.decode(pt)); });
  }

  var api = { ITER: ITER, normId: normId, normCode: normCode, prettyCode: prettyCode, newCode: newCode, idHash: idHash, seal: seal, open: open };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PortalCrypto = api;
})(this);
