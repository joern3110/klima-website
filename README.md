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
