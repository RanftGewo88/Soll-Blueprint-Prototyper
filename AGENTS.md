# Soll-Blueprint Prototyper – Hinweise für KI-Agenten

## Zweck
Web-Prototyp für Prozess- und Service Designer*innen: Prozess erfassen, Ist-Service-Blueprint, Ist-BPMN 2.0 (Grafik + XML für Signavio), bearbeitbarer Soll-Blueprint mit Vorschlägen (Verbesserung, Automatisierung, Quality Gates, IKS). Vorgänge je Fachbereich in eigene Ordner speichern.
Status: Prototyp, nur erfundene Testdaten.

## Befehle
- Installieren: nicht nötig (keine Abhängigkeiten)
- Starten (lokal): `python3 -m http.server 8000`, dann http://localhost:8000 öffnen
- Tests: noch keine automatisierten Tests im Repository
- Lint/Format: noch nicht eingerichtet
- Sicherheits-Audit: entfällt, solange es keine Pakete gibt

## Architektur
- Stack: statisches HTML, CSS und JavaScript (ES-Module), kein Build-Schritt
- Aufbau (eine Seite, Reiter über `#erfassen`, `#ist-blueprint`, `#ist-bpmn`, `#soll-blueprint`):
  - `index.html`: alle Reiter, Vorgangsleiste, Bestätigungsdialog
  - `js/app.js`: Einstieg, Reiter, Vorgang speichern/öffnen, Ist-Ansichten
  - `js/state.js`: Arbeitsstand im Speicher (Vorgang, Ist, Soll), Dateiformat `format: 2`
  - `js/erfassung.js`: Formular mit Pflichtfeldprüfung
  - `js/blueprint.js`: Darstellung Steckbrief, Ebenen-Liste
  - `js/editor.js`: bearbeitbare Blueprint-Tabelle (Ist und Soll) und Prozessbild, das automatisch aus den Schritten gezeichnet wird
  - `js/bpmn.js`: Layout, SVG und BPMN-2.0-XML mit BPMN DI (Koordinaten)
  - `js/soll.js`: Soll-Reiter (Probleme/Ziele, Vorschläge, bearbeitbare Tabelle, Soll-BPMN)
  - `js/vorschlaege.js`: regelbasierte Vorschläge und KI über `claude.use('sample')` (nur in claude.ai)
  - `js/ablage.js`: File System Access API (Ordner je Vorgang), Fallback Download
  - `css/style.css`: Design-Tokens nach Gewobag UI Farbpalette (Variante B, V11), Hell-/Dunkelmodus, responsive
  - `daten.json`: erfundener Beispielprozess
- Schnittstellen: keine
- Daten: nur erfundene Testdaten, nicht personenbezogen; nichts wird gespeichert oder übertragen

## Konventionen
- Inhalte immer per `textContent` ins DOM, nie per `innerHTML`.
- Keine externen Skripte, Schriften oder CDNs (Content-Security-Policy erlaubt nur `'self'`).
- Kein `localStorage`/`IndexedDB` für Inhalte; gespeichert wird nur über Vorgangsordner/Dateien.
- `window.claude` gibt es nur in der Claude-Ansicht; Code muss ohne funktionieren.
- BPMN-Änderungen mit einem BPMN-Parser (z. B. bpmn-moddle) gegenprüfen; jedes Element braucht Shape/Edge in BPMN DI.
- Relative Pfade, damit die App unter jedem Basis-Pfad läuft.
- Barrierefreiheit: beschriftete Felder, Fehlermeldungen per `aria-describedby`, Bedienelemente mindestens 44 px.

## Stolperfallen
- BPMN-Bilder werden nur aus den Blueprint-Schritten erzeugt; bearbeitet wird ausschließlich im Blueprint (Wunsch der Fachseite).
- `index.html` direkt per Doppelklick (file://) kann `daten.json` nicht laden; immer über einen lokalen Webserver starten.
- Prüfregel: Pflichtfelder gelten auch als offen, wenn „unklar“ eingetragen ist.
