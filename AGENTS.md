# Soll-Blueprint Prototyper – Hinweise für KI-Agenten

## Zweck
Web-Prototyp für Prozess- und Service Designer*innen: Fachbereiche erfassen Prozesse über ein einheitliches Formular, daraus entsteht ein Ist-Service-Blueprint.
Status: Prototyp (Version 1), nur erfundene Testdaten.

## Befehle
- Installieren: nicht nötig (keine Abhängigkeiten)
- Starten (lokal): `python3 -m http.server 8000`, dann http://localhost:8000 öffnen
- Tests: noch keine automatisierten Tests im Repository
- Lint/Format: noch nicht eingerichtet
- Sicherheits-Audit: entfällt, solange es keine Pakete gibt

## Architektur
- Stack: statisches HTML, CSS und JavaScript (ES-Module), kein Build-Schritt
- Aufbau:
  - `index.html` + `js/uebersicht.js`: Übersicht, lädt `daten.json` und zeigt den Ist-Blueprint
  - `erfassung.html` + `js/erfassung.js`: Erfassungsformular mit Pflichtfeldprüfung und JSON-Export
  - `js/blueprint.js`: gemeinsame Darstellung von Steckbrief und Blueprint
  - `css/style.css`: Design-Tokens nach Gewobag UI Farbpalette (Variante B, V11), Hell-/Dunkelmodus, responsive
  - `daten.json`: erfundener Beispielprozess
- Schnittstellen: keine
- Daten: nur erfundene Testdaten, nicht personenbezogen; nichts wird gespeichert oder übertragen

## Konventionen
- Inhalte immer per `textContent` ins DOM, nie per `innerHTML`.
- Keine externen Skripte, Schriften oder CDNs (Content-Security-Policy erlaubt nur `'self'`).
- Kein `localStorage`/`IndexedDB` für Formularinhalte.
- Relative Pfade, damit die App unter jedem Basis-Pfad läuft.
- Barrierefreiheit: beschriftete Felder, Fehlermeldungen per `aria-describedby`, Bedienelemente mindestens 44 px.

## Stolperfallen
- `index.html` direkt per Doppelklick (file://) kann `daten.json` nicht laden; immer über einen lokalen Webserver starten.
- Prüfregel: Pflichtfelder gelten auch als offen, wenn „unklar“ eingetragen ist.
