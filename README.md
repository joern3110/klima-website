# Website Klima- & Kältetechnik

Schnelle, schlanke Firmenwebsite: reines HTML/CSS, keine Cookies, kein Tracking, Schrift lokal eingebunden.
Veröffentlicht wird kostenlos über GitHub Pages: Jeder Push auf `main` baut die Seite neu.

## Aufbau
- `site.json`: Firmendaten (Name, Adresse, Kammer …). Alles in `[eckigen Klammern]` ist ein Platzhalter und wird auf der Seite gelb markiert.
- `src/pages/`: die Seiten (Start, Impressum, Datenschutz, 404).
- `src/partials/`: wiederkehrende Teile (Kopf, Menü, Fuß).
- `src/assets/`: CSS, JavaScript, Schrift (Manrope, SIL Open Font License), Bilder.
- `build.js`: setzt alles zusammen und legt es in `dist/`. Start: `node build.js`.

## Vor dem echten Start
1. Alle Platzhalter in `site.json` ausfüllen (der Build zeigt, wie viele noch offen sind).
2. `"entwurf": false` setzen: Dann entfallen der gelbe Vorschau-Balken und die Sperre für Suchmaschinen (noindex, robots.txt).
3. Eigene Domain eintragen (`"url"`) und bei GitHub Pages hinterlegen, alternativ zu einem Hoster in der EU umziehen. Dann den Abschnitt „Hosting“ in `src/pages/datenschutz.html` anpassen.
4. Impressum und Datenschutzerklärung einmal rechtlich prüfen lassen, z. B. über die Handwerkskammer.

## Kontaktformular
Das Formular öffnet das E-Mail-Programm des Besuchers mit einer fertigen Nachricht. Es werden keine Daten an einen Server geschickt. Ein echtes Formular mit Versand im Hintergrund lässt sich später nachrüsten, dann muss aber auch die Datenschutzerklärung erweitert werden.

## Serviceportal (portal.html)
Kunden mit Wartungsvertrag melden sich mit **Kundennummer + Zugangscode** an und sehen Vertrag, Anlagen, nächste Wartung und bisherige Einsätze.

**Sicherheit:** Jeder Vertrag liegt als eigene Datei in `src/portal-data/`, verschlüsselt mit AES-256-GCM. Der Schlüssel wird mit PBKDF2-SHA-256 (600 000 Runden) aus dem Zugangscode abgeleitet. Entschlüsselt wird nur im Browser des Kunden, der Code wird nirgends hin geschickt. Die Zugangscodes sind zufällig und 20 Zeichen lang (ca. 99 Bit), Durchprobieren ist damit aussichtslos. Der Dateiname ist ein SHA-256-Hash der Kundennummer.

**Vertrag anlegen oder ändern:**
1. Vertragsdaten als JSON in `vertraege/<name>.klartext.json` anlegen (Vorlage: `vertraege/demo.klartext.json`; der Ordner ist per .gitignore vom Repo ausgeschlossen).
2. `node tools/vertrag.js vertraege/<name>.klartext.json` → gibt den neuen Zugangscode aus und legt die verschlüsselte Datei ab.
3. Den Code dem Kunden mit den Vertragsunterlagen geben, committen, pushen. Fertig.
   Zum Ändern mit gleichem Code: `--code XXXXX-XXXXX-XXXXX-XXXXX` anhängen. Vertrag beenden: die Datei in `src/portal-data/` löschen.

**Grenzen (ohne eigenen Server):** Kunden können ihren Code nicht selbst ändern. Ein vergessener Code wird durch einen neuen ersetzt (Vertrag neu verschlüsseln). Wer mehr will (eigene Passwörter, Dokumente hochladen, Termine online buchen), braucht später ein kleines Backend.

Der Demo-Zugang (DEMO-1001) wird nur im Vorschau-Modus (`"entwurf": true`) ausgeliefert.
