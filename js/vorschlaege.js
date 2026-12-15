// Vorschläge für den Soll-Prozess: regelbasiert (lokal, ohne externen Dienst)
// und – wo verfügbar – von Claude (nur in der Claude-Ansicht, nach Zustimmung).

import { neueId } from './state.js';

export const KATEGORIEN = [
  { key: 'verbesserung', titel: 'Verbesserung' },
  { key: 'automatisierung', titel: 'Automatisierungspotenzial' },
  { key: 'qualitygate', titel: 'Quality Gate' },
  { key: 'iks', titel: 'IKS-Maßnahme' },
];
const GUELTIG = new Set(KATEGORIEN.map((k) => k.key));

const v = (kategorie, titel, beschreibung, schritt, begruendung) => ({
  id: neueId(), kategorie, titel, beschreibung, schritt, begruendung, quelle: 'Regel', status: 'offen',
});

const enthaelt = (text, muster) => muster.test(String(text || '').toLowerCase());

/** Regelbasierte Vorschläge aus Schritten, Problemen und Zielen. */
export function regelVorschlaege({ schritte, probleme, ziele }) {
  const out = [];
  const alleProbleme = probleme.map((p) => p.text).join(' ').toLowerCase();

  schritte.forEach((s, i) => {
    const nr = i + 1;
    const text = [s.painpoint, s.kundenaktion, s.frontstage, s.backstage, s.unterstuetzung].join(' ');
    const kern = [s.painpoint, s.backstage].join(' ');

    if (enthaelt(text, /telefon|mail|papier|excel|word|manuell|formular/)) {
      out.push(v('automatisierung', 'Strukturierte Online-Erfassung',
        'Eingang über ein digitales Formular mit Pflichtfeldern statt Telefon, Mail oder Papier; Daten fließen direkt ins Fachsystem.',
        nr, 'Mehrere Eingangskanäle und manuelle Übertragung erzeugen Aufwand und Fehler.'));
    }
    if (enthaelt(text, /unvollständig|rückfrage|fehlt|fehlende/)) {
      out.push(v('qualitygate', 'Vollständigkeitsprüfung am Eingang',
        'Pflichtangaben vor der Weiterbearbeitung prüfen; unvollständige Vorgänge gehen mit konkreter Rückfrage zurück.',
        nr, 'Unvollständige Angaben verursachen Rückfragen in späteren Schritten.'));
    }
    if (enthaelt(kern, /medienbruch|übertrag|doppelt/)) {
      out.push(v('automatisierung', 'Übergabe ohne Medienbruch',
        'Daten aus dem vorherigen Schritt automatisch übernehmen (Schnittstelle oder gemeinsames System), keine erneute Eingabe.',
        nr, 'Medienbrüche kosten Zeit und erzeugen Übertragungsfehler.'));
    }
    if (enthaelt(kern, /termin|anläuf|warte/)) {
      out.push(v('verbesserung', 'Terminvereinbarung mit Zeitfenstern',
        'Feste Zeitfenster oder Online-Terminauswahl anbieten; Terminbestätigung automatisch versenden.',
        nr, 'Mehrere Anläufe bis zum Termin verlängern die Durchlaufzeit.'));
    }
    if (enthaelt(kern, /erfährt|informier|rückmeldung|status/)) {
      out.push(v('automatisierung', 'Automatische Statusinformation',
        'Bei Statuswechseln (Eingang, Auftrag, Termin, Abschluss) automatisch informieren.',
        nr, 'Fehlende Information führt zu Nachfragen und Unzufriedenheit.'));
    }
    if (enthaelt(kern, /rechnung|zahlung|kosten/)) {
      out.push(v('iks', 'Rechnungsprüfung gegen Auftrag (Vier-Augen-Prinzip)',
        'Rechnung vor Freigabe mit Auftrag und Leistungsnachweis abgleichen; Freigabe durch eine zweite Person ab definierter Wertgrenze.',
        nr, 'Zahlungen ohne Abgleich sind ein typisches Risiko im internen Kontrollsystem.'));
    }
    if (enthaelt(kern, /auftrag|vergib|vergabe|beauftrag/)) {
      out.push(v('iks', 'Funktionstrennung bei der Auftragsvergabe',
        'Auftragsvergabe und Abnahme der Leistung durch unterschiedliche Rollen; Wertgrenzen für die Freigabe festlegen.',
        nr, 'Vergabe und Abnahme in einer Hand erhöhen das Risiko von Fehlern und Missbrauch.'));
    }
    if (enthaelt(text, /prüf|kontroll/) && !out.some((o) => o.kategorie === 'qualitygate' && o.schritt === nr)) {
      out.push(v('qualitygate', 'Prüfkriterien festlegen',
        'Eindeutige Kriterien für die Prüfung dokumentieren und das Ergebnis im Vorgang festhalten.',
        nr, 'Ohne feste Kriterien hängt das Ergebnis von der bearbeitenden Person ab.'));
    }
    const naechste = schritte[i + 1];
    if (naechste && s.rolle && naechste.rolle && s.rolle !== naechste.rolle && enthaelt(text, /medienbruch|unvollständig|rückfrage/)) {
      out.push(v('verbesserung', `Übergabe ${s.rolle} → ${naechste.rolle} klären`,
        'Übergabeinhalt und Zuständigkeit an der Schnittstelle festlegen (Checkliste der Übergabe).',
        nr, 'Probleme treten an der Übergabe zwischen zwei Rollen auf.'));
    }
  });

  if (schritte.length) {
    out.push(v('qualitygate', 'Abschlusskontrolle',
      'Vor dem Abschluss prüfen, ob das Ergebnis erreicht ist und alle Beteiligten informiert sind.',
      schritte.length, 'Ein definiertes Ende verhindert offene oder vergessene Vorgänge.'));
  }
  if (enthaelt(alleProbleme + ' ' + ziele.map((z) => z.text).join(' '), /schnell|zeit|dauer|lange/)) {
    out.push(v('verbesserung', 'Durchlaufzeit messen (KPI)',
      'Zeit vom Eingang bis zum Abschluss je Vorgang messen und regelmäßig auswerten.',
      null, 'Ziel oder Problem betrifft die Geschwindigkeit; ohne Messung ist die Verbesserung nicht belegbar.'));
  }

  // Jeder Vorschlag nur einmal: bevorzugt am Schritt, dessen Painpoint ihn auslöst.
  const painpointTreffer = (o) => {
    const st = o.schritt ? schritte[o.schritt - 1] : null;
    return st?.painpoint ? 1 : 0;
  };
  const beste = new Map();
  for (const o of out) {
    const k = `${o.kategorie}|${o.titel}`;
    const bisher = beste.get(k);
    if (!bisher || painpointTreffer(o) > painpointTreffer(bisher)) beste.set(k, o);
  }
  return [...beste.values()];
}

// ---------- KI (Claude) ----------

let sampleCap;
export async function kiVerfuegbar() {
  if (sampleCap !== undefined) return Boolean(sampleCap);
  try {
    sampleCap = window.claude?.use ? await window.claude.use('sample') : null;
  } catch {
    sampleCap = null;
  }
  return Boolean(sampleCap);
}

export async function kiVorschlaege({ prozess, schritte, probleme, ziele }, signal) {
  if (!(await kiVerfuegbar())) throw new Error('KI ist in dieser Ansicht nicht verfügbar.');
  const eingabe = {
    prozess: { name: prozess.name, fachbereich: prozess.fachbereich, ausloeser: prozess.ausloeser, ergebnis: prozess.ergebnis, nutzergruppe: prozess.nutzergruppe },
    soll_schritte: schritte.map((s, i) => ({
      nr: i + 1, bezeichnung: s.bezeichnung, rolle: s.rolle, kundenaktion: s.kundenaktion,
      frontstage: s.frontstage, backstage: s.backstage, unterstuetzung: s.unterstuetzung, painpoint: s.painpoint,
    })),
    probleme: probleme.map((p) => p.text),
    ziele: ziele.map((z) => z.text),
  };
  const prompt = `Du unterstützt Prozess- und Service Designer*innen eines Berliner Wohnungsunternehmens bei der Entwicklung eines Soll-Prozesses.
Analysiere den folgenden Prozess (Service-Blueprint-Schritte), die genannten Probleme und Zielsetzungen.
Mache 6 bis 12 konkrete, umsetzbare Vorschläge in genau diesen Kategorien:
- "verbesserung": Prozessverbesserung (Ablauf, Schnittstellen, Kundenerlebnis)
- "automatisierung": Automatisierungspotenzial (Workflow, Schnittstelle, Self-Service, Benachrichtigung)
- "qualitygate": Quality Gate (Prüfpunkt mit klarem Kriterium, der im Prozess als Entscheidung modelliert wird)
- "iks": Maßnahme des internen Kontrollsystems (Vier-Augen-Prinzip, Funktionstrennung, Freigabegrenzen, Protokollierung)
Beziehe jeden Vorschlag möglichst auf einen Schritt (Feld "schritt" = nr) und auf ein genanntes Problem oder Ziel.
Antworte ausschließlich als JSON-Array von Objekten mit den Feldern:
{"kategorie": "verbesserung|automatisierung|qualitygate|iks", "titel": "max. 8 Wörter", "beschreibung": "1-2 Sätze", "schritt": Zahl oder null, "begruendung": "1 Satz, Bezug auf Problem/Ziel"}
Deutsch, sachlich, keine Personennamen.

Daten:
${JSON.stringify(eingabe, null, 2)}`;

  const antwort = await sampleCap.json(prompt, { signal, modelTier: 'default' });
  const liste = Array.isArray(antwort) ? antwort : Array.isArray(antwort?.vorschlaege) ? antwort.vorschlaege : [];
  return liste
    .filter((o) => o && GUELTIG.has(o.kategorie) && o.titel)
    .slice(0, 20)
    .map((o) => {
      const nr = Number(o.schritt);
      return {
        id: neueId(),
        kategorie: o.kategorie,
        titel: String(o.titel).slice(0, 120),
        beschreibung: String(o.beschreibung || '').slice(0, 600),
        begruendung: String(o.begruendung || '').slice(0, 400),
        schritt: Number.isInteger(nr) && nr >= 1 && nr <= schritte.length ? nr : null,
        quelle: 'KI',
        status: 'offen',
      };
    });
}
