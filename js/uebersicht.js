import { renderBlueprint, renderSteckbrief } from './blueprint.js';

const steckbrief = document.getElementById('steckbrief');
const blueprint = document.getElementById('blueprint');
const status = document.getElementById('status');
const dateiInput = document.getElementById('datei');

function zeige(daten, quelle) {
  if (!daten || !daten.prozess || !Array.isArray(daten.schritte)) {
    status.textContent = 'Die Datei hat nicht das erwartete Format (prozess, schritte).';
    return;
  }
  renderSteckbrief(steckbrief, daten.prozess);
  renderBlueprint(blueprint, daten.schritte);
  status.textContent = `Angezeigt: ${quelle}`;
}

async function ladeBeispiel() {
  status.textContent = 'Beispielprozess wird geladen …';
  try {
    const antwort = await fetch('./daten.json', { cache: 'no-store' });
    if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
    zeige(await antwort.json(), 'Beispielprozess aus daten.json');
  } catch {
    status.textContent =
      'daten.json konnte nicht geladen werden. Bitte die Seite über einen lokalen Webserver öffnen (siehe README) oder unten eine Datei wählen.';
  }
}

// Eigene Datei (z. B. Export aus dem Formular) lokal öffnen – nichts wird hochgeladen.
dateiInput.addEventListener('change', async () => {
  const datei = dateiInput.files?.[0];
  if (!datei) return;
  try {
    zeige(JSON.parse(await datei.text()), `Datei „${datei.name}“`);
  } catch {
    status.textContent = 'Die Datei ist kein gültiges JSON.';
  }
});

ladeBeispiel();
