// Gemeinsame Bearbeitung für Ist und Soll:
// - bearbeitbare Blueprint-Tabelle
// - Prozessbild (BPMN) mit Auswahl und Bearbeitungsfeld

import { EBENEN } from './blueprint.js';
import { zeichne } from './bpmn.js';
import { neueId } from './state.js';

export function el(tag, attrs = {}, text) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else if (v !== false && v !== undefined) n.setAttribute(k, v === true ? '' : v);
  }
  if (text !== undefined) n.textContent = text;
  return n;
}

export const neuerSchritt = () => ({
  id: neueId(), bezeichnung: 'Neuer Schritt', rolle: '', kundenaktion: '', frontstage: '', backstage: '', unterstuetzung: '', painpoint: '',
});

/** Schritt-Operationen; geben true zurück, wenn sich etwas geändert hat. */
export const ops = {
  verschiebe(schritte, i, d) {
    const j = i + d;
    if (j < 0 || j >= schritte.length) return false;
    [schritte[i], schritte[j]] = [schritte[j], schritte[i]];
    return true;
  },
  einfuegen(schritte, pos, vorlage = {}) {
    schritte.splice(pos, 0, { ...neuerSchritt(), rolle: vorlage.rolle || '' });
    return true;
  },
  entfernen(schritte, i) {
    schritte.splice(i, 1);
    return true;
  },
};

function feld(s, key, label, onChange, mehrzeilig = true) {
  const f = mehrzeilig ? el('textarea', { rows: 3, 'aria-label': label }) : el('input', { 'aria-label': label, autocomplete: 'off' });
  f.value = s[key] || '';
  f.addEventListener('input', () => { s[key] = f.value; onChange(false); });
  return f;
}

/**
 * Bearbeitbare Blueprint-Tabelle.
 * @param {HTMLElement} ziel
 * @param {{schritte:object[], titel:string, painpointTitel?:string, zusatz?:{titel:string, render:(td:HTMLElement, s:object)=>void},
 *          onChange:(strukturell:boolean)=>void}} o
 */
export function renderSchrittTabelle(ziel, o) {
  const { schritte, onChange } = o;
  ziel.replaceChildren();
  if (!schritte.length) {
    ziel.append(el('p', { class: 'leer' }, 'Noch keine Schritte.'));
    return;
  }
  const struktur = (fn) => () => { if (fn()) onChange(true); };
  const wrap = el('div', { class: 'blueprint-scroll', tabindex: 0, role: 'region', 'aria-label': `${o.titel}, horizontal scrollbar` });
  const t = el('table', { class: 'blueprint bearbeitbar' });
  t.append(el('caption', {}, `${o.titel} (bearbeitbar): Ebenen je Prozessschritt`));
  const kopf = el('tr');
  kopf.append(el('th', { scope: 'col' }, 'Ebene'));
  schritte.forEach((s, i) => {
    const n = i + 1;
    const th = el('th', { scope: 'col' });
    th.append(el('span', { class: 'nr' }, String(n)));
    th.append(feld(s, 'bezeichnung', `Schritt ${n}: Bezeichnung`, onChange, false));
    const rolle = feld(s, 'rolle', `Schritt ${n}: Rolle`, onChange, false);
    rolle.placeholder = 'Rolle';
    th.append(rolle);
    const akt = el('div', { class: 'spalten-aktionen' });
    akt.append(
      el('button', { type: 'button', class: 'mini', 'aria-label': `Schritt ${n} nach links`, disabled: i === 0, on: { click: struktur(() => ops.verschiebe(schritte, i, -1)) } }, '←'),
      el('button', { type: 'button', class: 'mini', 'aria-label': `Schritt ${n} nach rechts`, disabled: i === schritte.length - 1, on: { click: struktur(() => ops.verschiebe(schritte, i, 1)) } }, '→'),
      el('button', { type: 'button', class: 'mini', 'aria-label': `Neuen Schritt nach Schritt ${n} einfügen`, on: { click: struktur(() => ops.einfuegen(schritte, i + 1, s)) } }, '+'),
      el('button', { type: 'button', class: 'mini gefahr', 'aria-label': `Schritt ${n} entfernen`, on: { click: struktur(() => ops.entfernen(schritte, i)) } }, '×'),
    );
    th.append(akt);
    kopf.append(th);
  });
  const thead = el('thead');
  thead.append(kopf);
  const tbody = el('tbody');
  for (const e of [...EBENEN, { key: 'painpoint', titel: o.painpointTitel || 'Painpoint' }]) {
    const tr = el('tr', { class: `ebene-${e.key}` });
    tr.append(el('th', { scope: 'row' }, e.titel));
    schritte.forEach((s, i) => { const td = el('td'); td.append(feld(s, e.key, `${e.titel}, Schritt ${i + 1}`, onChange)); tr.append(td); });
    tbody.append(tr);
  }
  if (o.zusatz) {
    const tr = el('tr', { class: 'ebene-massnahmen' });
    tr.append(el('th', { scope: 'row' }, o.zusatz.titel));
    for (const s of schritte) { const td = el('td'); o.zusatz.render(td, s); tr.append(td); }
    tbody.append(tr);
  }
  t.append(thead, tbody);
  wrap.append(t);
  ziel.append(wrap);
}

/**
 * Prozessbild (nur Anzeige): wird aus den Blueprint-Schritten erzeugt und folgt jeder Änderung.
 * @param {{bild:HTMLElement, titel:string, modell:()=>object, schritte:()=>object[]}} o
 */
export function prozessbild(o) {
  let timer;
  function render() {
    clearTimeout(timer);
    if (!o.bild.isConnected || o.bild.closest('[hidden]')) return;
    if (!o.schritte().length) {
      o.bild.replaceChildren(el('p', { class: 'leer' }, 'Noch keine Schritte.'));
      return;
    }
    zeichne(o.bild, o.modell(), o.titel);
  }
  return {
    render,
    /** Verzögert neu zeichnen, damit Tippen flüssig bleibt. */
    spaeter() { clearTimeout(timer); timer = setTimeout(render, 300); },
  };
}
