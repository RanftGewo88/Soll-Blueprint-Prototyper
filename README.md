# Soll-Blueprint Prototyper

Web-Prototyp, mit dem Fachbereiche einen Prozess über ein einheitliches Formular erfassen. Aus den Angaben entsteht ein Ist-Service-Blueprint mit den Ebenen Kundenaktion, Frontstage, Backstage und Unterstützung.

> **Prototyp – nur erfundene Testdaten, nicht für den Betrieb.** Keine echten Prozess- oder Personendaten eingeben.

## Umfang Version 1
- **Prozess erfassen** (`erfassung.html`): Steckbrief und Prozessschritte, Pflichtfelder werden sofort geprüft. Leere oder als „unklar“ markierte Pflichtfelder sowie Schritte ohne ausführende Rolle werden als Rückfrage gemeldet. Das Ergebnis lässt sich als JSON exportieren.
- **Ist-Blueprint** (`index.html`): zeigt den erfundenen Beispielprozess aus `daten.json` oder eine exportierte JSON-Datei.
- Keine Anmeldung, keine Datenbank. Eingaben bleiben im Browserfenster und werden nirgendwohin übertragen.

Spätere Ausbaustufen (nicht in Version 1): BPMN-Erzeugung, KI-Analyse, Soll-Bearbeitung, Ist-Soll-Vergleich, Kommentare und Benachrichtigungen, Anbindungen.

## Starten
Voraussetzung: Python 3 (nur als einfacher lokaler Webserver).

```bash
python3 -m http.server 8000
```

Dann im Browser http://localhost:8000 öffnen.

## Vor einer Nutzung durch andere
Sobald Fachbereiche konzernweit damit arbeiten oder echte Daten verarbeitet werden, wird aus dem Prototyp eine Entwicklung. Dann sind nötig: Ablage in Azure DevOps, Abgleich des Dunkelmodus und der Schrift mit dem Gewobag-Corporate-Design, PWA-Grundgerüst, automatisierte Tests (inkl. Barrierefreiheit nach WCAG 2.1 AA), Dokumentation nach Gewobag-Standard und Abstimmung mit der IT.

## Verantwortlich
[TODO: Verantwortliche Rolle bzw. Team eintragen]
