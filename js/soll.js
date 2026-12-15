// Reiter „Soll-Blueprint“: Probleme und Ziele, Vorschläge, bearbeitbarer Blueprint, Soll-BPMN.

import { state, melde, neueId, sollAusIst } from './state.js';
import { renderSchrittTabelle, prozessbild, el, ops } from './editor.js';
import { KATEGORIEN, regelVorschlaege, kiVorschlaege, kiVerfuegbar } from './vorschlaege.js';
import { baueModell, alsXml } from './bpmn.js';
import { speichereDatei, kopiere, dateiname } from './ablage.js';

const $ = (id) => document.getElementById(id);


const katTitel = (key) => KATEGORIEN.find((k) => k.key === key)?.titel || key;
const angenommen = () => state.soll.vorschlaege.filter((v) => v.status === 'angenommen');
const angenommenFuer = (schrittId) => angenommen().filter((v) => v.schrittId === schrittId);

function geaendert(strukturell = false) {
  state.soll.bearbeitet = true;
  melde('soll');
  if (strukturell) renderSoll();
  else bild?.spaeter();
}

// ---------- Probleme und Ziele ----------

function renderEintraege(listeId, eintraege, wort) {
  const ul = $(listeId);
  ul.replaceChildren();
  if (!eintraege.length) ul.append(el('li', { class: 'leer' }, `Noch keine ${wort === 'Problem' ? 'Probleme' : 'Ziele'} erfasst.`));
  eintraege.forEach((e, i) => {
    const ta = el('textarea', { rows: 2, 'aria-label': `${wort} ${i + 1}`, on: { input: (ev) => { e.text = ev.target.value; geaendert(); } } });
    ta.value = e.text || '';
    const del = el('button', { type: 'button', class: 'link', 'aria-label': `${wort} ${i + 1} entfernen`,
      on: { click: () => { eintraege.splice(i, 1); geaendert(true); } } }, 'Entfernen');
    const kopf = el('div', { class: 'eintrag-kopf' });
    if (e.schritt) kopf.append(el('span', { class: 'marke' }, `aus Ist-Schritt ${e.schritt}`));
    kopf.append(del);
    const li = el('li');
    li.append(ta, kopf);
    ul.append(li);
  });
}

// ---------- Vorschläge ----------

function vorschlagKarte(v) {
  const schritt = state.soll.schritte.find((s) => s.id === v.schrittId);
  const nr = schritt ? state.soll.schritte.indexOf(schritt) + 1 : null;
  const li = el('li', { class: `vorschlag status-${v.status}` });
  const kopf = el('div', { class: 'vorschlag-kopf' });
  kopf.append(el('span', { class: `marke kat-${v.kategorie}` }, katTitel(v.kategorie)), el('span', { class: 'marke quelle' }, v.quelle));
  if (v.status !== 'offen') kopf.append(el('span', { class: 'marke' }, v.status === 'angenommen' ? 'Angenommen' : 'Abgelehnt'));
  li.append(kopf, el('h4', {}, v.titel));
  if (v.beschreibung) li.append(el('p', {}, v.beschreibung));
  li.append(el('p', { class: 'hilfe' }, nr ? `Bezug: Schritt ${nr} – ${schritt.bezeichnung || ''}` : 'Bezug: gesamter Prozess'));
  if (v.begruendung) li.append(el('p', { class: 'hilfe' }, `Begründung: ${v.begruendung}`));

  const setze = (status) => () => { v.status = v.status === status ? 'offen' : status; geaendert(true); };
  const akt = el('div', { class: 'aktionen' });
  akt.append(
    el('button', { type: 'button', class: v.status === 'angenommen' ? 'primaer' : 'sekundaer', 'aria-pressed': String(v.status === 'angenommen'), on: { click: setze('angenommen') } }, 'Annehmen'),
    el('button', { type: 'button', class: v.status === 'abgelehnt' ? 'gefahr aktiv' : 'gefahr', 'aria-pressed': String(v.status === 'abgelehnt'), on: { click: setze('abgelehnt') } }, 'Ablehnen'),
  );
  li.append(akt);
  return li;
}

function renderVorschlaege() {
  const ziel = $('vorschlaege');
  ziel.replaceChildren();
  const alle = state.soll.vorschlaege;
  if (!alle.length) {
    ziel.append(el('p', { class: 'leer' }, 'Noch keine Vorschläge. Probleme und Ziele prüfen, dann Vorschläge erzeugen.'));
    return;
  }
  const zeigeAbgelehnt = $('zeige-abgelehnt').checked;
  for (const k of KATEGORIEN) {
    const liste = alle.filter((v) => v.kategorie === k.key);
    if (!liste.length) continue;
    const an = liste.filter((v) => v.status === 'angenommen').length;
    const ab = liste.filter((v) => v.status === 'abgelehnt').length;
    const gruppe = el('section', { class: 'vorschlag-gruppe' });
    gruppe.append(el('h3', {}, `${k.titel} (${an} angenommen, ${liste.length - an - ab} offen, ${ab} abgelehnt)`));
    const ul = el('ul', { class: 'vorschlag-liste' });
    for (const v of liste) if (zeigeAbgelehnt || v.status !== 'abgelehnt') ul.append(vorschlagKarte(v));
    gruppe.append(ul);
    ziel.append(gruppe);
  }
}

function uebernimmVorschlaege(neue, quelle) {
  const nachNr = (nr) => (nr ? state.soll.schritte[nr - 1]?.id || null : null);
  const bisher = state.soll.vorschlaege.filter((v) => !(v.quelle === quelle && v.status === 'offen'));
  const schluessel = new Set(bisher.map((v) => `${v.kategorie}|${v.titel}|${v.schrittId}`));
  for (const v of neue) {
    v.schrittId = nachNr(v.schritt);
    delete v.schritt;
    const k = `${v.kategorie}|${v.titel}|${v.schrittId}`;
    if (!schluessel.has(k)) { bisher.push(v); schluessel.add(k); }
  }
  state.soll.vorschlaege = bisher;
  geaendert(true);
}

let kiAbbruch = null;
async function erzeugeKi() {
  const status = $('vorschlag-status');
  kiAbbruch = new AbortController();
  $('ki-vorschlaege').disabled = true;
  $('ki-abbrechen').hidden = false;
  status.textContent = 'Claude erstellt Vorschläge …';
  try {
    const neue = await kiVorschlaege({ prozess: state.ist.prozess, ...state.soll }, kiAbbruch.signal);
    uebernimmVorschlaege(neue, 'KI');
    status.textContent = `${neue.length} KI-Vorschläge erhalten. Bitte fachlich prüfen.`;
  } catch (e) {
    const code = e?.code;
    status.textContent = code === 'not_granted' ? 'KI-Nutzung wurde nicht erlaubt.'
      : code === 'rate_limited' ? 'Zu viele Anfragen – bitte später erneut versuchen.'
        : e?.name === 'AbortError' ? 'Abgebrochen.'
          : `KI-Vorschläge nicht möglich: ${e?.message || 'unbekannter Fehler'}`;
  } finally {
    $('ki-vorschlaege').disabled = false;
    $('ki-abbrechen').hidden = true;
    kiAbbruch = null;
  }
}

// ---------- Bearbeitbarer Soll-Blueprint ----------

function massnahmenZelle(td, s) {
  const ul = el('ul', { class: 'massnahmen' });
  for (const v of angenommenFuer(s.id)) {
    const li = el('li');
    li.append(el('span', { class: `marke kat-${v.kategorie}` }, katTitel(v.kategorie)), el('span', {}, ` ${v.titel} `),
      el('button', { type: 'button', class: 'link', 'aria-label': `Maßnahme ${v.titel} zurücknehmen`, on: { click: () => { v.status = 'offen'; geaendert(true); } } }, 'zurücknehmen'));
    ul.append(li);
  }
  td.append(ul);
}

function renderTabelle() {
  renderSchrittTabelle($('soll-tabelle'), {
    schritte: state.soll.schritte,
    titel: 'Soll-Service-Blueprint',
    painpointTitel: 'Painpoint (verbleibend)',
    zusatz: { titel: 'Maßnahmen', render: massnahmenZelle },
    onChange: (strukturell) => geaendert(strukturell),
  });

  const ueber = $('soll-uebergreifend');
  ueber.replaceChildren();
  const allg = angenommen().filter((v) => !v.schrittId || !state.soll.schritte.some((x) => x.id === v.schrittId));
  if (allg.length) {
    ueber.append(el('h3', {}, 'Übergreifende Maßnahmen'));
    const ul = el('ul', { class: 'massnahmen' });
    for (const v of allg) {
      const li = el('li');
      li.append(el('span', { class: `marke kat-${v.kategorie}` }, katTitel(v.kategorie)), el('span', {}, ` ${v.titel}: ${v.beschreibung}`));
      ul.append(li);
    }
    ueber.append(ul);
  }
}

// ---------- Soll-BPMN ----------


export function sollModell() {
  const schritte = state.soll.schritte.map((s) => ({ ...s, massnahmen: angenommenFuer(s.id) }));
  const qualityGates = [];
  state.soll.schritte.forEach((s, i) => {
    for (const v of angenommenFuer(s.id).filter((x) => x.kategorie === 'qualitygate')) {
      qualityGates.push({ nachSchritt: i + 1, titel: `${v.titel}: ok?` });
    }
  });
  const prozess = state.ist.prozess;
  return baueModell(prozess, schritte, { qualityGates, titel: `${prozess.name || 'Prozess'} (Soll)` });
}

let bild;
function renderBpmn() { bild?.render(); }

// ---------- Gesamt ----------

export function renderSoll() {
  renderEintraege('probleme', state.soll.probleme, 'Problem');
  renderEintraege('ziele', state.soll.ziele, 'Ziel');
  renderVorschlaege();
  renderTabelle();
  renderBpmn();
}

export function zeigeIstGeaendert(an) {
  $('soll-ist-geaendert').hidden = !an;
}

export function initSoll() {
  $('problem-hinzu').addEventListener('click', () => {
    state.soll.probleme.push({ id: neueId(), text: '' });
    geaendert(true);
    $('probleme').querySelector('li:last-child textarea')?.focus();
  });
  $('ziel-hinzu').addEventListener('click', () => {
    state.soll.ziele.push({ id: neueId(), text: '' });
    geaendert(true);
    $('ziele').querySelector('li:last-child textarea')?.focus();
  });
  $('regel-vorschlaege').addEventListener('click', () => {
    const neue = regelVorschlaege(state.soll);
    uebernimmVorschlaege(neue, 'Regel');
    $('vorschlag-status').textContent = `${neue.length} regelbasierte Vorschläge erzeugt.`;
  });
  $('ki-vorschlaege').addEventListener('click', erzeugeKi);
  $('ki-abbrechen').addEventListener('click', () => kiAbbruch?.abort());
  $('zeige-abgelehnt').addEventListener('change', renderVorschlaege);
  $('soll-schritt-hinzu').addEventListener('click', () => {
    const letzte = state.soll.schritte[state.soll.schritte.length - 1];
    ops.einfuegen(state.soll.schritte, state.soll.schritte.length, letzte);
    geaendert(true);
  });
  bild = prozessbild({
    bild: $('soll-bpmn'),
    titel: 'Soll-Prozess als BPMN-Diagramm',
    modell: sollModell,
    schritte: () => state.soll.schritte,
  });
  $('soll-neu').addEventListener('click', () => {
    sollAusIst();
    zeigeIstGeaendert(false);
    melde('soll');
    renderSoll();
  });

  const xml = () => alsXml(sollModell());
  const name = () => `${dateiname(state.vorgang.name || state.ist.prozess.name)}_soll.bpmn`;
  $('soll-bpmn-download').addEventListener('click', async () => {
    try { await speichereDatei(name(), xml(), 'application/xml'); $('soll-bpmn-status').textContent = `${name()} bereitgestellt.`; }
    catch { $('soll-bpmn-status').textContent = 'Download nicht möglich. Bitte „XML kopieren“ nutzen.'; }
  });
  $('soll-bpmn-kopieren').addEventListener('click', async () => {
    try { await kopiere(xml()); $('soll-bpmn-status').textContent = 'XML in die Zwischenablage kopiert.'; }
    catch { $('soll-bpmn-status').textContent = 'Kopieren wurde vom Browser blockiert.'; }
  });

  // KI-Knopf erst zeigen, wenn die Plattform sie anbietet (nur in der Claude-Ansicht).
  kiVerfuegbar().then((ja) => {
    $('ki-vorschlaege').hidden = !ja;
    $('ki-hinweis').hidden = !ja;
  });
}
