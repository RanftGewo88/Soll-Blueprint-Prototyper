// Einstieg: Reiter, Vorgangsleiste, Ist-Ansichten.

import { state, abonniere, melde, setzeIst, ladeDaten, alsDatei, neuerVorgang, sollAusIst } from './state.js';
import { renderSteckbrief } from './blueprint.js';
import { baueModell, alsXml } from './bpmn.js';
import { renderSchrittTabelle, prozessbild, ops } from './editor.js';
import { initErfassung, fuelleFormular } from './erfassung.js';
import { initSoll, renderSoll, sollModell, zeigeIstGeaendert } from './soll.js';
import {
  dateiname, speichereDatei, kopiere, ordnerMoeglich,
  speichereVorgang, oeffneVorgangsordner, speichereInGeoeffnetenOrdner,
} from './ablage.js';

const $ = (id) => document.getElementById(id);
const REITER = ['erfassen', 'ist-blueprint', 'ist-bpmn', 'soll-blueprint'];
let ungespeichert = false;

// ---------- Reiter ----------

function zeigeReiter() {
  const name = REITER.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'ist-blueprint';
  for (const r of REITER) $(`ansicht-${r}`).hidden = r !== name;
  document.querySelectorAll('[data-reiter]').forEach((a) => {
    if (a.dataset.reiter === name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (name === 'erfassen') fuelleFormular(state.ist);
  if (name === 'ist-bpmn') renderIstBpmn();
  if (name === 'soll-blueprint') renderSoll();
  if (name === 'ist-blueprint') renderIst();
}

function geheZu(name) {
  if (location.hash === `#${name}`) zeigeReiter();
  else location.hash = name;
  requestAnimationFrame(() => $(`ansicht-${name}`).querySelector('h1')?.focus());
}

// ---------- Ist ----------

/** Ist wurde im Blueprint geändert; das BPMN-Bild wird beim Öffnen des Reiters neu erzeugt. */
function istGeaendert(strukturell) {
  melde('ist');
  if (!state.soll.bearbeitet) sollAusIst();
  else zeigeIstGeaendert(true);
  if (strukturell) renderIstTabelle();
}

function renderIstTabelle() {
  renderSchrittTabelle($('ist-blueprint'), {
    schritte: state.ist.schritte,
    titel: 'Ist-Service-Blueprint',
    onChange: istGeaendert,
  });
}

function renderIst() {
  renderSteckbrief($('ist-steckbrief'), state.ist.prozess);
  renderIstTabelle();
}

const istModell = () => baueModell(state.ist.prozess, state.ist.schritte, { titel: state.ist.prozess.name || 'Prozess (Ist)' });

let istBild;
function renderIstBpmn() {
  istBild.render();
}

// ---------- Vorgang ----------

function ordnerName() {
  const v = state.vorgang;
  return `${dateiname(v.fachbereich)}_${dateiname(v.name || state.ist.prozess.name)}_${v.id}`;
}

function vorgangsDateien() {
  const dateien = [{ name: 'vorgang.json', text: JSON.stringify(alsDatei(), null, 2), mime: 'application/json' }];
  if (state.ist.schritte.length) dateien.push({ name: 'ist-prozess.bpmn', text: alsXml(istModell()), mime: 'application/xml' });
  if (state.soll.schritte.length) dateien.push({ name: 'soll-prozess.bpmn', text: alsXml(sollModell()), mime: 'application/xml' });
  return dateien;
}

function status(text) { $('vorgang-status').textContent = text; }

async function speichern(neuWaehlen = false) {
  if (!state.vorgang.name.trim() || !state.vorgang.fachbereich.trim()) {
    status('Bitte Vorgang und Fachbereich eintragen – daraus entsteht der Ordnername.');
    (state.vorgang.name.trim() ? $('vorgang-fb') : $('vorgang-name')).focus();
    return;
  }
  try {
    const dateien = vorgangsDateien();
    const ergebnis = (!neuWaehlen && (await speichereInGeoeffnetenOrdner(dateien)))
      || (await speichereVorgang(ordnerName(), dateien, { neuWaehlen }));
    ungespeichert = false;
    status(ergebnis);
  } catch (e) {
    status(e?.name === 'AbortError' ? 'Speichern abgebrochen.' : `Speichern nicht möglich: ${e?.message || e}`);
  }
}

function bestaetige(text) {
  if (!ungespeichert) return Promise.resolve(true);
  const d = $('bestaetigung');
  $('bestaetigung-text').textContent = text;
  return new Promise((ok) => {
    const klick = (e) => {
      if (e.target.value) { d.close(); d.removeEventListener('click', klick); ok(e.target.value === 'ja'); }
    };
    d.addEventListener('click', klick);
    d.addEventListener('cancel', () => { d.removeEventListener('click', klick); ok(false); }, { once: true });
    d.showModal();
  });
}

function vorgangGeladen(text) {
  ungespeichert = false;
  zeigeIstGeaendert(false);
  zeigeVorgang();
  status(text);
  zeigeReiter();
}

async function oeffnen() {
  if (!(await bestaetige('Der aktuelle Vorgang hat nicht gespeicherte Änderungen. Trotzdem einen anderen Vorgang öffnen?'))) return;
  if (ordnerMoeglich()) {
    try {
      const r = await oeffneVorgangsordner();
      ladeDaten(r.daten);
      vorgangGeladen(`Vorgang aus Ordner „${r.ordner}“ geöffnet. Speichern schreibt wieder in diesen Ordner.`);
    } catch (e) {
      if (e?.name !== 'AbortError') status(`Öffnen nicht möglich: ${e?.message || e}`);
    }
    return;
  }
  $('vorgang-datei').click();
}

function zeigeVorgang() {
  $('vorgang-name').value = state.vorgang.name || '';
  $('vorgang-fb').value = state.vorgang.fachbereich || '';
}

// ---------- Start ----------

function init() {
  initErfassung((daten) => {
    const sollWarBearbeitet = state.soll.bearbeitet;
    setzeIst(daten);
    zeigeVorgang();
    zeigeIstGeaendert(sollWarBearbeitet);
    status('Ist-Stand übernommen. Blueprint, BPMN und Soll-Ausgangsstand sind aktualisiert.');
    geheZu('ist-blueprint');
  });
  initSoll();
  istBild = prozessbild({
    bild: $('ist-bpmn'),
    titel: 'Ist-Prozess als BPMN-Diagramm',
    modell: istModell,
    schritte: () => state.ist.schritte,
  });
  $('ist-schritt-hinzu').addEventListener('click', () => {
    const s = state.ist.schritte;
    ops.einfuegen(s, s.length, s[s.length - 1]);
    istGeaendert(true);
  });

  abonniere(() => { ungespeichert = true; });
  window.addEventListener('beforeunload', (e) => { if (ungespeichert) e.preventDefault(); });
  window.addEventListener('hashchange', zeigeReiter);

  $('vorgang-name').addEventListener('input', (e) => { state.vorgang.name = e.target.value; melde('vorgang'); });
  $('vorgang-fb').addEventListener('input', (e) => { state.vorgang.fachbereich = e.target.value; melde('vorgang'); });
  $('vorgang-speichern').addEventListener('click', () => speichern(false));
  $('vorgang-speichern-unter').addEventListener('click', () => speichern(true));
  $('vorgang-speichern-unter').hidden = !ordnerMoeglich();
  $('vorgang-oeffnen').addEventListener('click', oeffnen);
  $('vorgang-neu').addEventListener('click', async () => {
    if (!(await bestaetige('Der aktuelle Vorgang hat nicht gespeicherte Änderungen. Trotzdem einen neuen Vorgang beginnen?'))) return;
    neuerVorgang();
    vorgangGeladen('Neuer Vorgang angelegt. Bitte Vorgang, Fachbereich und Prozess erfassen.');
    ungespeichert = false;
    geheZu('erfassen');
  });
  $('vorgang-datei').addEventListener('change', async () => {
    const datei = $('vorgang-datei').files?.[0];
    $('vorgang-datei').value = '';
    if (!datei) return;
    try {
      ladeDaten(JSON.parse(await datei.text()));
      vorgangGeladen(`Vorgang aus Datei „${datei.name}“ geöffnet.`);
    } catch (e) {
      status(`Öffnen nicht möglich: ${e?.message || 'keine gültige Datei'}`);
    }
  });

  const istName = () => `${dateiname(state.vorgang.name || state.ist.prozess.name)}_ist.bpmn`;
  $('ist-bpmn-download').addEventListener('click', async () => {
    try { await speichereDatei(istName(), alsXml(istModell()), 'application/xml'); $('ist-bpmn-status').textContent = `${istName()} bereitgestellt.`; }
    catch { $('ist-bpmn-status').textContent = 'Download nicht möglich. Bitte „XML kopieren“ nutzen.'; }
  });
  $('ist-bpmn-kopieren').addEventListener('click', async () => {
    try { await kopiere(alsXml(istModell())); $('ist-bpmn-status').textContent = 'XML in die Zwischenablage kopiert.'; }
    catch { $('ist-bpmn-status').textContent = 'Kopieren wurde vom Browser blockiert.'; }
  });

  zeigeReiter();
  ladeBeispiel();
}

async function ladeBeispiel() {
  try {
    const r = await fetch('./daten.json', { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    ladeDaten(await r.json());
    vorgangGeladen('Beispielvorgang geladen (erfundene Daten). Zum Speichern Vorgang und Fachbereich eintragen.');
  } catch {
    status('Kein Beispiel geladen. „Neuer Vorgang“ oder „Vorgang öffnen“ wählen.');
  }
}

init();
