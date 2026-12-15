// Erzeugt aus Prozessschritten ein BPMN-2.0-Modell: Layout, SVG-Grafik und XML
// inklusive Diagramm-Koordinaten (BPMN DI), damit Signavio die Anordnung übernimmt.

const POOL_KOPF = 30;
const BAHN_KOPF = 30;
const BAHN_H = 140;
const DX = 170;
const TASK = { w: 120, h: 80 };
const EVENT = 36;
const GW = 50;
const ANM_H = 64;

/**
 * @param {object} prozess Steckbrief (name, ausloeser, ergebnis)
 * @param {object[]} schritte Schritte mit bezeichnung, rolle, painpoint, frontstage, backstage, unterstuetzung
 * @param {{qualityGates?: {nachSchritt:number, titel:string}[], titel?: string}} opts
 */
export function baueModell(prozess, schritte, opts = {}) {
  const rollen = [];
  for (const s of schritte) {
    const r = (s.rolle || 'Ohne Rolle').trim();
    if (!rollen.includes(r)) rollen.push(r);
  }
  if (!rollen.length) rollen.push('Prozess');

  const mitAnm = schritte.some((s) => s.painpoint);
  const poolY = mitAnm ? 20 + ANM_H + 30 : 20;
  const poolX = 20;
  const bahnY = (i) => poolY + i * BAHN_H;
  const mitteY = (i) => bahnY(i) + BAHN_H / 2;
  const bahnVon = (s) => Math.max(0, rollen.indexOf((s?.rolle || 'Ohne Rolle').trim()));

  const knoten = [];
  const fluesse = [];
  const anmerkungen = [];
  let x = poolX + POOL_KOPF + BAHN_KOPF + 40;
  let n = 0;
  const id = (p) => `${p}_${++n}`;

  const start = { id: id('StartEvent'), typ: 'startEvent', name: prozess.ausloeser || 'Start', bahn: bahnVon(schritte[0]) };
  Object.assign(start, { x, y: mitteY(start.bahn) - EVENT / 2, w: EVENT, h: EVENT });
  knoten.push(start);
  x += EVENT + DX - TASK.w / 2 - 10;

  let vorher = start;
  const gates = opts.qualityGates || [];

  schritte.forEach((s, i) => {
    const bahn = bahnVon(s);
    const task = {
      id: id('Task'),
      typ: 'task',
      index: i,
      name: s.bezeichnung || `Schritt ${i + 1}`,
      doku: [
        s.kundenaktion && `Kundenaktion: ${s.kundenaktion}`,
        s.frontstage && `Frontstage: ${s.frontstage}`,
        s.backstage && `Backstage: ${s.backstage}`,
        s.unterstuetzung && `Unterstützung: ${s.unterstuetzung}`,
        ...(s.massnahmen || []).map((m) => `Maßnahme (${m.kategorie}): ${m.titel}`),
      ].filter(Boolean).join('\n'),
      bahn, x, y: mitteY(bahn) - TASK.h / 2, w: TASK.w, h: TASK.h,
    };
    knoten.push(task);
    fluesse.push({ id: id('Flow'), von: vorher, nach: task });
    if (s.painpoint) {
      anmerkungen.push({ id: id('TextAnnotation'), assoc: id('Association'), text: s.painpoint, zu: task, x: task.x, y: 20, w: TASK.w + 30, h: ANM_H });
    }
    x += TASK.w + 50;
    vorher = task;

    for (const g of gates.filter((q) => q.nachSchritt === i + 1)) {
      const gw = { id: id('Gateway'), typ: 'exclusiveGateway', name: g.titel || 'Prüfung bestanden?', bahn, x, y: mitteY(bahn) - GW / 2, w: GW, h: GW };
      knoten.push(gw);
      fluesse.push({ id: id('Flow'), von: task, nach: gw });
      fluesse.push({ id: id('Flow'), von: gw, nach: task, name: 'nein', zurueck: true });
      x += GW + 50;
      vorher = gw;
      vorher.jaFluss = true;
    }
  });

  const ende = { id: id('EndEvent'), typ: 'endEvent', name: prozess.ergebnis || 'Ende', bahn: vorher.bahn };
  Object.assign(ende, { x: x + 20, y: mitteY(ende.bahn) - EVENT / 2, w: EVENT, h: EVENT });
  knoten.push(ende);
  fluesse.push({ id: id('Flow'), von: vorher, nach: ende, name: vorher.jaFluss ? 'ja' : '' });
  // „ja“ an den Ausgang jedes Gateways, der nicht zurückführt
  for (const f of fluesse) if (f.von.typ === 'exclusiveGateway' && !f.zurueck) f.name = 'ja';

  const poolW = ende.x + EVENT + 60 - poolX;
  const pool = { id: 'Participant_1', name: opts.titel || prozess.name || 'Prozess', x: poolX, y: poolY, w: poolW, h: rollen.length * BAHN_H };
  const bahnen = rollen.map((r, i) => ({ id: `Lane_${i + 1}`, name: r, x: poolX + POOL_KOPF, y: bahnY(i), w: poolW - POOL_KOPF, h: BAHN_H }));

  for (const f of fluesse) f.punkte = wegpunkte(f);
  return { pool, bahnen, knoten, fluesse, anmerkungen, breite: poolX + poolW + 20, hoehe: poolY + pool.h + 20 };
}

function wegpunkte(f) {
  const a = f.von;
  const b = f.nach;
  if (f.zurueck) {
    const ax = a.x + a.w / 2;
    const bx = b.x + b.w / 2;
    const unten = Math.max(a.y + a.h, b.y + b.h) + 16;
    return [[ax, a.y + a.h], [ax, unten], [bx, unten], [bx, b.y + b.h]];
  }
  const sx = a.x + a.w;
  const sy = a.y + a.h / 2;
  const tx = b.x;
  const ty = b.y + b.h / 2;
  if (Math.abs(sy - ty) < 1) return [[sx, sy], [tx, ty]];
  const mx = Math.round((sx + tx) / 2);
  return [[sx, sy], [mx, sy], [mx, ty], [tx, ty]];
}

// ---------- XML ----------

const esc = (t) => String(t ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export function alsXml(m) {
  const ein = new Map();
  const aus = new Map();
  for (const f of m.fluesse) {
    (aus.get(f.von.id) || aus.set(f.von.id, []).get(f.von.id)).push(f.id);
    (ein.get(f.nach.id) || ein.set(f.nach.id, []).get(f.nach.id)).push(f.id);
  }
  const L = [];
  L.push('<?xml version="1.0" encoding="UTF-8"?>');
  L.push('<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="Definitions_1" targetNamespace="urn:soll-blueprint-prototyper" exporter="Soll-Blueprint Prototyper" exporterVersion="2">');
  L.push(`  <bpmn:collaboration id="Collaboration_1"><bpmn:participant id="${m.pool.id}" name="${esc(m.pool.name)}" processRef="Process_1" /></bpmn:collaboration>`);
  L.push('  <bpmn:process id="Process_1" isExecutable="false">');
  L.push('    <bpmn:laneSet id="LaneSet_1">');
  m.bahnen.forEach((b, i) => {
    L.push(`      <bpmn:lane id="${b.id}" name="${esc(b.name)}">`);
    for (const k of m.knoten.filter((k) => k.bahn === i)) L.push(`        <bpmn:flowNodeRef>${k.id}</bpmn:flowNodeRef>`);
    L.push('      </bpmn:lane>');
  });
  L.push('    </bpmn:laneSet>');
  for (const k of m.knoten) {
    L.push(`    <bpmn:${k.typ} id="${k.id}" name="${esc(k.name)}">`);
    if (k.doku) L.push(`      <bpmn:documentation>${esc(k.doku)}</bpmn:documentation>`);
    for (const f of ein.get(k.id) || []) L.push(`      <bpmn:incoming>${f}</bpmn:incoming>`);
    for (const f of aus.get(k.id) || []) L.push(`      <bpmn:outgoing>${f}</bpmn:outgoing>`);
    L.push(`    </bpmn:${k.typ}>`);
  }
  for (const f of m.fluesse) {
    L.push(`    <bpmn:sequenceFlow id="${f.id}"${f.name ? ` name="${esc(f.name)}"` : ''} sourceRef="${f.von.id}" targetRef="${f.nach.id}" />`);
  }
  for (const a of m.anmerkungen) {
    L.push(`    <bpmn:textAnnotation id="${a.id}"><bpmn:text>${esc(a.text)}</bpmn:text></bpmn:textAnnotation>`);
    L.push(`    <bpmn:association id="${a.assoc}" sourceRef="${a.zu.id}" targetRef="${a.id}" />`);
  }
  L.push('  </bpmn:process>');
  L.push('  <bpmndi:BPMNDiagram id="BPMNDiagram_1">');
  L.push('    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Collaboration_1">');
  const box = (o) => `<dc:Bounds x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" />`;
  L.push(`      <bpmndi:BPMNShape id="${m.pool.id}_di" bpmnElement="${m.pool.id}" isHorizontal="true">${box(m.pool)}</bpmndi:BPMNShape>`);
  for (const b of m.bahnen) L.push(`      <bpmndi:BPMNShape id="${b.id}_di" bpmnElement="${b.id}" isHorizontal="true">${box(b)}</bpmndi:BPMNShape>`);
  for (const k of m.knoten) {
    const marker = k.typ === 'exclusiveGateway' ? ' isMarkerVisible="true"' : '';
    L.push(`      <bpmndi:BPMNShape id="${k.id}_di" bpmnElement="${k.id}"${marker}>${box(k)}</bpmndi:BPMNShape>`);
  }
  for (const f of m.fluesse) {
    L.push(`      <bpmndi:BPMNEdge id="${f.id}_di" bpmnElement="${f.id}">${f.punkte.map(([x, y]) => `<di:waypoint x="${x}" y="${y}" />`).join('')}</bpmndi:BPMNEdge>`);
  }
  for (const a of m.anmerkungen) {
    L.push(`      <bpmndi:BPMNShape id="${a.id}_di" bpmnElement="${a.id}">${box(a)}</bpmndi:BPMNShape>`);
    const x = a.zu.x + a.zu.w / 2;
    L.push(`      <bpmndi:BPMNEdge id="${a.assoc}_di" bpmnElement="${a.assoc}"><di:waypoint x="${x}" y="${a.zu.y}" /><di:waypoint x="${x}" y="${a.y + a.h}" /></bpmndi:BPMNEdge>`);
  }
  L.push('    </bpmndi:BPMNPlane>');
  L.push('  </bpmndi:BPMNDiagram>');
  L.push('</bpmn:definitions>');
  return L.join('\n') + '\n';
}

// ---------- SVG ----------

const NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs = {}, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

function umbrechen(text, max) {
  const woerter = String(text).split(/\s+/);
  const zeilen = [];
  let z = '';
  for (const w of woerter) {
    if ((z + ' ' + w).trim().length > max && z) { zeilen.push(z); z = w; } else z = (z + ' ' + w).trim();
  }
  if (z) zeilen.push(z);
  return zeilen;
}

function textBlock(text, cx, cy, max, maxZeilen, cls) {
  let zeilen = umbrechen(text, max);
  if (zeilen.length > maxZeilen) zeilen = [...zeilen.slice(0, maxZeilen - 1), zeilen[maxZeilen - 1] + ' …'];
  const t = s('text', { class: cls, 'text-anchor': 'middle' });
  const start = cy - ((zeilen.length - 1) * 14) / 2;
  zeilen.forEach((z, i) => t.append(s('tspan', { x: cx, y: start + i * 14 + 4 }, z)));
  return t;
}

export function zeichne(ziel, m, titel) {
  ziel.replaceChildren();
  const svg = s('svg', { viewBox: `0 0 ${m.breite} ${m.hoehe}`, width: m.breite, height: m.hoehe, class: 'bpmn', role: 'img', 'aria-label': titel });
  svg.append(s('title', {}, titel));
  const defs = s('defs');
  const pfeil = s('marker', { id: 'pfeil', viewBox: '0 0 10 10', refX: 10, refY: 5, markerWidth: 8, markerHeight: 8, orient: 'auto-start-reverse' });
  pfeil.append(s('path', { d: 'M0,0 L10,5 L0,10 z', class: 'pfeilspitze' }));
  defs.append(pfeil);
  svg.append(defs);

  const p = m.pool;
  svg.append(s('rect', { x: p.x, y: p.y, width: p.w, height: p.h, class: 'pool' }));
  svg.append(s('rect', { x: p.x, y: p.y, width: POOL_KOPF, height: p.h, class: 'pool-kopf' }));
  const pt = s('text', { class: 'pool-text', 'text-anchor': 'middle', transform: `translate(${p.x + 19} ${p.y + p.h / 2}) rotate(-90)` }, p.name);
  svg.append(pt);
  for (const b of m.bahnen) {
    svg.append(s('rect', { x: b.x, y: b.y, width: b.w, height: b.h, class: 'bahn' }));
    svg.append(s('line', { x1: b.x + BAHN_KOPF, y1: b.y, x2: b.x + BAHN_KOPF, y2: b.y + b.h, class: 'bahn-linie' }));
    const bg = s('g', { class: 'bahn-kopf' });
    bg.append(s('rect', { x: b.x, y: b.y, width: BAHN_KOPF, height: b.h, class: 'bahn-flaeche' }));
    const lt = s('text', { class: 'bahn-text', 'text-anchor': 'middle', transform: `translate(${b.x + 19} ${b.y + b.h / 2}) rotate(-90)` });
    umbrechen(b.name, 18).slice(0, 2).forEach((z, i, arr) => lt.append(s('tspan', { x: 0, y: (i - (arr.length - 1) / 2) * 13 }, z)));
    bg.append(lt);
    svg.append(bg);
  }

  for (const f of m.fluesse) {
    svg.append(s('polyline', { points: f.punkte.map((pt) => pt.join(',')).join(' '), class: 'fluss', 'marker-end': 'url(#pfeil)' }));
    if (f.name) {
      const [x, y] = f.zurueck ? [(f.punkte[1][0] + f.punkte[2][0]) / 2, f.punkte[1][1] + 13] : [f.punkte[0][0] + 14, f.punkte[0][1] - 6];
      svg.append(s('text', { x, y, class: 'fluss-text', 'text-anchor': 'middle' }, f.name));
    }
  }

  for (const a of m.anmerkungen) {
    const x = a.zu.x + a.zu.w / 2;
    svg.append(s('line', { x1: x, y1: a.zu.y, x2: x, y2: a.y + a.h, class: 'assoziation' }));
    svg.append(s('rect', { x: a.x, y: a.y, width: a.w, height: a.h, class: 'anmerkung-flaeche' }));
    svg.append(s('path', { d: `M${a.x + 12},${a.y} L${a.x},${a.y} L${a.x},${a.y + a.h} L${a.x + 12},${a.y + a.h}`, class: 'anmerkung' }));
    svg.append(textBlock(a.text, a.x + a.w / 2, a.y + a.h / 2, 22, 4, 'anmerkung-text'));
  }

  for (const k of m.knoten) {
    const cx = k.x + k.w / 2;
    const cy = k.y + k.h / 2;
    const g = s('g', { class: `knoten knoten-${k.typ}` });
    g.append(s('title', {}, k.name));
    if (k.typ === 'task') {
      g.append(s('rect', { x: k.x, y: k.y, width: k.w, height: k.h, rx: 10, class: 'task' }));
      g.append(textBlock(k.name, cx, cy, 16, 4, 'task-text'));
    } else if (k.typ === 'exclusiveGateway') {
      g.append(s('path', { d: `M${cx},${k.y} L${k.x + k.w},${cy} L${cx},${k.y + k.h} L${k.x},${cy} z`, class: 'gateway' }));
      g.append(s('path', { d: `M${cx - 9},${cy - 9} L${cx + 9},${cy + 9} M${cx + 9},${cy - 9} L${cx - 9},${cy + 9}`, class: 'gateway-x' }));
      g.append(textBlock(k.name, cx, k.y - 22, 18, 2, 'label-text'));
    } else {
      g.append(s('circle', { cx, cy, r: EVENT / 2, class: k.typ === 'endEvent' ? 'event ende' : 'event' }));
      g.append(textBlock(k.name, cx, k.y + k.h + 22, 18, 3, 'label-text'));
    }
    svg.append(g);
  }

  const rahmen = document.createElement('div');
  rahmen.className = 'bpmn-scroll';
  rahmen.tabIndex = 0;
  rahmen.setAttribute('role', 'region');
  rahmen.setAttribute('aria-label', `${titel}, horizontal scrollbar`);
  rahmen.append(svg);
  ziel.append(rahmen);
}
