import { renderBlueprint, renderSteckbrief } from './blueprint.js';

const form = document.getElementById('erfassung');
const schrittListe = document.getElementById('schritte');
const vorlage = document.getElementById('schritt-vorlage');
const fehlerBox = document.getElementById('fehler');
const auswertung = document.getElementById('auswertung');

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
  // Sofortige Prüfung beim Verlassen des Feldes, danach bei jeder Eingabe.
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

function neuerSchritt() {
  const li = vorlage.content.firstElementChild.cloneNode(true);
  const id = `s${Date.now()}${Math.floor(Math.random() * 1000)}`;
  li.querySelectorAll('[data-feld]').forEach((feld) => {
    feld.id = `${id}-${feld.dataset.feld}`;
    const label = li.querySelector(`label[data-fuer="${feld.dataset.feld}"]`);
    if (label) label.htmlFor = feld.id;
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
  for (const key of ['name', 'fachbereich', 'verantwortlicheRolle', 'ausloeser', 'ergebnis', 'nutzergruppe', 'ziel']) {
    prozess[key] = String(fd.get(key) || '').trim();
  }
  const schritte = [...schrittListe.children].map((li) => {
    const s = {};
    li.querySelectorAll('[data-feld]').forEach((f) => (s[f.dataset.feld] = f.value.trim()));
    return s;
  });
  return { hinweis: 'Mit dem Prototyp erfasst. Nur fiktive Daten.', prozess, schritte };
}

function exportiere(daten) {
  const blob = new Blob([JSON.stringify(daten, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `prozess-${(daten.prozess.name || 'entwurf').toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

form.querySelectorAll('input, textarea').forEach((f) => {
  if (!f.closest('template')) verdrahte(f);
});
neuerSchritt();

document.getElementById('schritt-hinzu').addEventListener('click', () => {
  neuerSchritt().querySelector('[data-feld]').focus();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const felder = [...form.querySelectorAll('input, textarea')];
  const fehlerhaft = felder.filter((f) => zeigeFeldfehler(f));

  if (fehlerhaft.length) {
    fehlerBox.hidden = false;
    fehlerBox.querySelector('p').textContent =
      `${fehlerhaft.length} Pflichtangabe(n) fehlen oder sind als „unklar“ markiert. Bitte ergänzen.`;
    fehlerBox.focus();
    auswertung.hidden = true;
    return;
  }
  fehlerBox.hidden = true;

  const daten = sammleDaten();
  renderSteckbrief(document.getElementById('auswertung-steckbrief'), daten.prozess);
  renderBlueprint(document.getElementById('auswertung-blueprint'), daten.schritte);
  auswertung.hidden = false;
  auswertung.querySelector('h2').focus();
  document.getElementById('export').onclick = () => exportiere(daten);
  const kopierStatus = document.getElementById('kopier-status');
  kopierStatus.textContent = '';
  document.getElementById('kopieren').onclick = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(daten, null, 2));
      kopierStatus.textContent = 'JSON in die Zwischenablage kopiert.';
    } catch {
      kopierStatus.textContent = 'Kopieren wurde vom Browser blockiert.';
    }
  };
});
