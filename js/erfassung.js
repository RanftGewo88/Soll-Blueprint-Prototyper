// Erfassungsformular: Pflichtfeldprüfung und Übernahme als Ist-Stand.

const FELDER = ['name', 'fachbereich', 'verantwortlicheRolle', 'ausloeser', 'ergebnis', 'nutzergruppe', 'ziel'];

const form = document.getElementById('erfassung');
const schrittListe = document.getElementById('schritte');
const vorlage = document.getElementById('schritt-vorlage');
const fehlerBox = document.getElementById('fehler');

// Prüfregel: leer oder als „unklar“ markiert = Rückfrage nötig.
function pruefeFeld(feld) {
  if (!feld.required) return '';
  const wert = feld.value.trim();
  if (!wert) return 'Pflichtfeld – bitte ausfüllen.';
  if (wert.toLowerCase() === 'unklar') return 'Als „unklar“ markiert – Rückfrage nötig.';
  return '';
}

function zeigeFeldfehler(feld) {
  const meldung = pruefeFeld(feld);
  const hinweis = document.getElementById(feld.dataset.fehlerId);
  feld.setAttribute('aria-invalid', meldung ? 'true' : 'false');
  if (hinweis) hinweis.textContent = meldung;
  return meldung;
}

let zaehler = 0;
function verdrahte(feld) {
  zaehler += 1;
  const fehlerId = `fehler-${zaehler}`;
  feld.dataset.fehlerId = fehlerId;
  const hinweis = document.createElement('span');
  hinweis.id = fehlerId;
  hinweis.className = 'feldfehler';
  hinweis.setAttribute('aria-live', 'polite');
  feld.insertAdjacentElement('afterend', hinweis);
  feld.setAttribute('aria-describedby', [feld.getAttribute('aria-describedby'), fehlerId].filter(Boolean).join(' '));
  feld.addEventListener('blur', () => zeigeFeldfehler(feld));
  feld.addEventListener('input', () => {
    if (feld.getAttribute('aria-invalid') === 'true') zeigeFeldfehler(feld);
  });
}

function nummeriere() {
  [...schrittListe.children].forEach((li, i) => {
    li.querySelector('.schritt-nr').textContent = `Schritt ${i + 1}`;
    li.querySelector('.entfernen').disabled = schrittListe.children.length === 1;
  });
}

function neuerSchritt(werte = {}) {
  const li = vorlage.content.firstElementChild.cloneNode(true);
  const id = `s${++zaehler}`;
  li.querySelectorAll('[data-feld]').forEach((feld) => {
    feld.id = `${id}-${feld.dataset.feld}`;
    const label = li.querySelector(`label[data-fuer="${feld.dataset.feld}"]`);
    if (label) label.htmlFor = feld.id;
    feld.value = werte[feld.dataset.feld] || '';
    verdrahte(feld);
  });
  li.querySelector('.entfernen').addEventListener('click', () => {
    li.remove();
    nummeriere();
    schrittListe.lastElementChild?.querySelector('[data-feld]')?.focus();
  });
  schrittListe.append(li);
  nummeriere();
  return li;
}

function sammleDaten() {
  const fd = new FormData(form);
  const prozess = {};
  for (const key of FELDER) prozess[key] = String(fd.get(key) || '').trim();
  const schritte = [...schrittListe.children].map((li) => {
    const s = {};
    li.querySelectorAll('[data-feld]').forEach((f) => (s[f.dataset.feld] = f.value.trim()));
    return s;
  });
  return { prozess, schritte };
}

/** Formular mit einem Ist-Stand füllen. */
export function fuelleFormular(ist) {
  for (const key of FELDER) form.elements[key].value = ist.prozess?.[key] || '';
  form.querySelectorAll('[aria-invalid]').forEach((f) => f.setAttribute('aria-invalid', 'false'));
  form.querySelectorAll('.feldfehler').forEach((h) => (h.textContent = ''));
  schrittListe.replaceChildren();
  (ist.schritte?.length ? ist.schritte : [{}]).forEach((s) => neuerSchritt(s));
  fehlerBox.hidden = true;
}

/** @param {(daten:{prozess:object,schritte:object[]}) => void} beiUebernahme */
export function initErfassung(beiUebernahme) {
  form.querySelectorAll('input, textarea').forEach((f) => verdrahte(f));
  document.getElementById('schritt-hinzu').addEventListener('click', () => {
    neuerSchritt().querySelector('[data-feld]').focus();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fehlerhaft = [...form.querySelectorAll('input, textarea')].filter((f) => zeigeFeldfehler(f));
    if (fehlerhaft.length) {
      fehlerBox.hidden = false;
      fehlerBox.querySelector('p').textContent =
        `${fehlerhaft.length} Pflichtangabe(n) fehlen oder sind als „unklar“ markiert. Bitte ergänzen.`;
      fehlerBox.focus();
      return;
    }
    fehlerBox.hidden = true;
    beiUebernahme(sammleDaten());
  });
}
