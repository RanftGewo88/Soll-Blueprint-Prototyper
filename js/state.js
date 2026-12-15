// Gemeinsamer Arbeitsstand eines Vorgangs (nur im Speicher dieses Browserfensters).
// Gespeichert wird ausschließlich über „Vorgang speichern“ (Ordner oder Datei).

export const FORMAT_VERSION = 2;

const leererSoll = () => ({ schritte: [], probleme: [], ziele: [], vorschlaege: [], bearbeitet: false });

export const state = {
  vorgang: { id: '', name: '', fachbereich: '', angelegt: '', geaendert: '' },
  ist: { prozess: {}, schritte: [] },
  soll: leererSoll(),
};

const hoerer = new Set();
export function abonniere(fn) { hoerer.add(fn); }
export function melde(was) {
  state.vorgang.geaendert = new Date().toISOString();
  for (const fn of hoerer) fn(was);
}

export function neueId() {
  return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)).slice(0, 8);
}

const kopie = (x) => JSON.parse(JSON.stringify(x));

export function sollAusIst() {
  const probleme = state.ist.schritte
    .map((s, i) => (s.painpoint ? { id: neueId(), text: s.painpoint, schritt: i + 1 } : null))
    .filter(Boolean);
  const ziele = state.ist.prozess.ziel ? [{ id: neueId(), text: state.ist.prozess.ziel }] : [];
  state.soll = {
    schritte: state.ist.schritte.map((s) => ({ ...kopie(s), id: neueId(), massnahmen: [] })),
    probleme,
    ziele,
    vorschlaege: [],
    bearbeitet: false,
  };
}

/** Übernimmt einen neuen Ist-Stand. Ein unbearbeiteter Soll-Stand wird neu aufgebaut. */
export function setzeIst(daten) {
  state.ist = { prozess: { ...(daten.prozess || {}) }, schritte: kopie(daten.schritte || []) };
  if (!state.vorgang.name) state.vorgang.name = state.ist.prozess.name || '';
  if (!state.vorgang.fachbereich) state.vorgang.fachbereich = state.ist.prozess.fachbereich || '';
  if (!state.soll.bearbeitet) sollAusIst();
  melde('ist');
}

/** Lädt eine Datei: kompletter Vorgang (Format 2) oder reine Prozessdaten wie daten.json. */
export function ladeDaten(daten) {
  if (!daten || typeof daten !== 'object') throw new Error('Kein gültiges Format.');
  if (daten.format === FORMAT_VERSION && daten.ist) {
    state.vorgang = { ...state.vorgang, ...daten.vorgang };
    state.ist = { prozess: { ...daten.ist.prozess }, schritte: kopie(daten.ist.schritte || []) };
    state.soll = { ...leererSoll(), ...kopie(daten.soll || {}) };
    if (!state.soll.schritte.length) sollAusIst();
    state.soll.schritte.forEach((s) => { s.id ||= neueId(); s.massnahmen ||= []; });
    melde('alles');
    return;
  }
  if (daten.prozess && Array.isArray(daten.schritte)) {
    state.vorgang = { id: neueId(), name: daten.prozess.name || '', fachbereich: daten.prozess.fachbereich || '', angelegt: new Date().toISOString(), geaendert: '' };
    state.soll = leererSoll();
    setzeIst(daten);
    melde('alles');
    return;
  }
  throw new Error('Die Datei hat nicht das erwartete Format.');
}

export function alsDatei() {
  return {
    format: FORMAT_VERSION,
    hinweis: 'Arbeitsstand des Soll-Blueprint Prototypers.',
    vorgang: state.vorgang,
    ist: state.ist,
    soll: state.soll,
  };
}

export function neuerVorgang() {
  state.vorgang = { id: neueId(), name: '', fachbereich: '', angelegt: new Date().toISOString(), geaendert: '' };
  state.ist = { prozess: {}, schritte: [] };
  state.soll = leererSoll();
  melde('alles');
}
