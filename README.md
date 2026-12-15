# Soll-Blueprint Prototyper

Web-Prototyp für Prozess- und Service Designer*innen. Fachbereiche erfassen einen Prozess über ein einheitliches Formular. Daraus entstehen Ist-Service-Blueprint, Ist-BPMN 2.0 (Grafik und XML für Signavio) und ein bearbeitbarer Soll-Blueprint mit Vorschlägen.

> **Prototyp – nur erfundene Testdaten, nicht für den Betrieb.** Keine echten Prozess- oder Personendaten eingeben.

## Reiter
1. **Erfassen:** Steckbrief und Prozessschritte. Pflichtfelder werden sofort geprüft; leere oder als „unklar“ markierte Pflichtfelder und Schritte ohne Rolle werden als Rückfrage gemeldet.
2. **Ist-Blueprint:** Kundenaktion, Frontstage, Backstage, Unterstützung, Painpoints. Direkt in der Tabelle bearbeitbar (Texte, Rollen, Reihenfolge, Schritte hinzufügen/entfernen). Ist der Soll-Blueprint noch unverändert, zieht er mit; sonst erscheint dort ein Hinweis.
3. **Ist-BPMN:** Pool mit einer Bahn je Rolle, Start, Aufgaben, Ende, Painpoints als Anmerkungen. Download als `.bpmn` (BPMN 2.0 XML mit Diagramm-Koordinaten) für den Import in Signavio. Das Bild wird nicht separat bearbeitet, sondern folgt automatisch dem Ist-Blueprint.
4. **Soll-Blueprint:** startet als Kopie des Ist-Stands und ist frei bearbeitbar (Texte, Rollen, Reihenfolge, Schritte hinzufügen/entfernen). Dazu:
   - Bereich für **Probleme** (vorbelegt aus den Painpoints) und **Zielsetzungen**
   - **Vorschläge** zu Verbesserung, Automatisierungspotenzial, Quality Gates und IKS-Maßnahmen, jeweils annehmen oder ablehnen. Angenommene Vorschläge stehen als Maßnahmen beim Schritt; angenommene Quality Gates werden im Soll-BPMN zur Prüfung (Gateway mit Rücksprung).
   - **Soll-BPMN** als Grafik und `.bpmn`-Download

### Vorschläge: Regeln und KI
- **Regelbasiert** (immer verfügbar): entstehen im Browser aus Painpoints, Beschreibungen, Problemen und Zielen. Keine Daten verlassen den Rechner.
- **KI (Claude):** nur in der Claude-Ansicht (claude.ai) verfügbar und erst nach Zustimmung im Browser. Gesendet werden Steckbrief, Soll-Schritte, Probleme und Ziele des Vorgangs.
- In der eigenständigen Version (dieses Repository, lokal gestartet) gibt es nur die regelbasierten Vorschläge. Die Anbindung eines KI-Dienstes setzt dessen Freigabe durch die IT voraus (OpenAI-kompatible Schnittstelle vorgesehen).

## Vorgänge und Ablage
Jeder Prozess ist ein **Vorgang** mit Name und Fachbereich. So können mehrere Fachbereiche das Tool nutzen und ihre Inhalte getrennt ablegen.
- **Vorgang speichern:** In Edge und Chrome einen Zielordner wählen. Das Tool legt darin je Vorgang einen eigenen Unterordner `fachbereich_vorgang_id` an mit
  - `vorgang.json` (kompletter Arbeitsstand: Ist, Soll, Probleme, Ziele, Vorschläge)
  - `ist-prozess.bpmn` und `soll-prozess.bpmn`
- Weitere Speichervorgänge schreiben in denselben Ordner; „Anderen Zielordner wählen“ fragt neu.
- **Vorgang öffnen:** den Ordner eines Vorgangs wählen.
- Browser ohne Ordnerzugriff (z. B. Firefox, Claude-Ansicht): Die Dateien werden einzeln heruntergeladen (mit dem Ordnernamen als Präfix); geöffnet wird über die Datei `vorgang.json`.
- Nichts wird im Browser oder auf einem Server gespeichert. Nicht gespeicherte Änderungen gehen beim Schließen verloren (der Browser warnt).

## Starten
Voraussetzung: Python 3 (nur als einfacher lokaler Webserver).

```bash
python3 -m http.server 8000
```

Dann im Browser http://localhost:8000 öffnen.

## Vor einer Nutzung durch andere
Sobald Fachbereiche damit arbeiten oder echte Prozessdaten verarbeitet werden, ist es kein Prototyp mehr. Dann sind nötig: Ablage in Azure DevOps, Sicherheitsprüfung, Abstimmung mit der IT (Betrieb, Ablageort der Vorgänge, Freigabe eines KI-Dienstes), automatisierte Tests inkl. Barrierefreiheit nach WCAG 2.1 AA, PWA-Grundgerüst, Abgleich von Dunkelmodus und Schrift mit dem Corporate Design, Dokumentation nach Gewobag-Standard.

## Verantwortlich
[TODO: Verantwortliche Rolle bzw. Team eintragen]
