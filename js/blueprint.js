// Zeichnet einen Ist-Service-Blueprint aus Prozessdaten (Format siehe daten.json).
// Wird von der Übersicht (index.html) und vom Erfassungsformular genutzt.

export const EBENEN = [
  { key: 'kundenaktion', titel: 'Kundenaktion' },
  { key: 'frontstage', titel: 'Frontstage' },
  { key: 'backstage', titel: 'Backstage' },
  { key: 'unterstuetzung', titel: 'Unterstützung' },
];

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text; // nie innerHTML: keine Einschleusung von Code
  return node;
}

export function renderSteckbrief(ziel, prozess) {
  ziel.replaceChildren();
  const felder = [
    ['Fachbereich', prozess.fachbereich],
    ['Prozessverantwortliche Rolle', prozess.verantwortlicheRolle],
    ['Auslöser', prozess.ausloeser],
    ['Ergebnis', prozess.ergebnis],
    ['Nutzergruppe', prozess.nutzergruppe],
    ['Ziel', prozess.ziel],
  ];
  const dl = el('dl', { class: 'steckbrief' });
  for (const [titel, wert] of felder) {
    if (!wert) continue;
    dl.append(el('dt', {}, titel), el('dd', {}, wert));
  }
  ziel.append(el('h2', {}, prozess.name || 'Ohne Namen'), dl);
}

export function renderBlueprint(ziel, schritte) {
  ziel.replaceChildren();
  if (!schritte || schritte.length === 0) {
    ziel.append(el('p', { class: 'leer' }, 'Noch keine Prozessschritte vorhanden.'));
    return;
  }

  const wrapper = el('div', { class: 'blueprint-scroll', tabindex: '0', role: 'region', 'aria-label': 'Service Blueprint, horizontal scrollbar' });
  const table = el('table', { class: 'blueprint' });
  table.append(el('caption', {}, 'Ist-Service-Blueprint: Ebenen (Zeilen) je Prozessschritt (Spalten)'));

  const thead = el('thead');
  const kopf = el('tr');
  kopf.append(el('th', { scope: 'col' }, 'Ebene'));
  schritte.forEach((s, i) => {
    const th = el('th', { scope: 'col' });
    th.append(el('span', { class: 'nr' }, `${i + 1}`), document.createTextNode(' ' + (s.bezeichnung || '')));
    if (s.rolle) th.append(el('span', { class: 'rolle' }, s.rolle));
    kopf.append(th);
  });
  thead.append(kopf);

  const tbody = el('tbody');
  for (const ebene of EBENEN) {
    const tr = el('tr', { class: `ebene-${ebene.key}` });
    tr.append(el('th', { scope: 'row' }, ebene.titel));
    for (const s of schritte) tr.append(el('td', {}, s[ebene.key] || ''));
    tbody.append(tr);
  }
  const pp = el('tr', { class: 'ebene-painpoint' });
  pp.append(el('th', { scope: 'row' }, 'Painpoints'));
  for (const s of schritte) {
    const td = el('td');
    if (s.painpoint) td.append(el('span', { class: 'painpoint' }, s.painpoint));
    pp.append(td);
  }
  tbody.append(pp);

  table.append(thead, tbody);
  wrapper.append(table);
  ziel.append(wrapper);
}
