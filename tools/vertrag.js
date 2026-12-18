'use strict';
/*
 * Verschlüsselt einen Servicevertrag für das Kundenportal.
 *
 *   node tools/vertrag.js pfad/zum/vertrag.klartext.json [--code XXXXX-XXXXX-XXXXX-XXXXX]
 *
 * - Ohne --code wird ein zufälliger Zugangscode erzeugt (20 Zeichen, ca. 99 Bit Zufall).
 * - Ergebnis: src/portal-data/<hash>.json – AES-256-GCM, Schlüssel aus dem Code per PBKDF2-SHA-256
 *   (600 000 Runden). Der Dateiname ist ein SHA-256-Hash der Kundennummer, verrät sie also nicht.
 * - Die Klartext-Datei gehört NICHT ins Repo (.gitignore) – nach dem Verschlüsseln sicher ablegen oder löschen.
 */
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');
const { subtle } = webcrypto;
const P = require('../src/assets/js/portal-crypto.js');

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) { console.error('Aufruf: node tools/vertrag.js vertrag.klartext.json [--code ...]'); process.exit(1); }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const id = data && data.kunde && data.kunde.kundennummer;
  if (!id) throw new Error('kunde.kundennummer fehlt');
  const ci = args.indexOf('--code');
  const code = ci >= 0 ? args[ci + 1] : P.newCode(webcrypto);
  if (P.normCode(code).length < 16) throw new Error('Zugangscode zu kurz (mind. 16 Zeichen)');
  const name = await P.idHash(subtle, id);
  const box = await P.seal(subtle, (n) => webcrypto.getRandomValues(new Uint8Array(n)), name, code, data);
  const out = path.join(__dirname, '../src/portal-data', `${name}.json`);
  fs.writeFileSync(out, JSON.stringify(box) + '\n');
  console.log(`Gespeichert: ${path.relative(process.cwd(), out)}`);
  console.log(`Kundennummer: ${id}`);
  console.log(`Zugangscode:  ${P.prettyCode(code)}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
