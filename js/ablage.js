// Speichern und Öffnen von Vorgängen.
// Bevorzugt: Ordnerzugriff des Browsers (Edge/Chrome). Je Vorgang wird im gewählten
// Zielordner ein eigener Unterordner angelegt. Sonst: Dateien einzeln herunterladen.

let downloadsCap; // Plattform-Download (nur in der Claude-Ansicht), sonst null
async function downloads() {
  if (downloadsCap !== undefined) return downloadsCap;
  try {
    downloadsCap = window.claude?.use ? await window.claude.use('downloads') : null;
  } catch {
    downloadsCap = null;
  }
  return downloadsCap;
}

export function dateiname(text) {
  return (text || 'unbenannt')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'unbenannt';
}

/** Eine Datei an den Browser übergeben (Download). */
export async function speichereDatei(name, text, mime = 'application/octet-stream') {
  const cap = await downloads();
  if (cap) {
    await cap.save({ filename: name, data: new Blob([text], { type: mime }) });
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function kopiere(text) {
  await navigator.clipboard.writeText(text);
}

export const ordnerMoeglich = () => typeof window.showDirectoryPicker === 'function' && window.self === window.top;

let zielordner = null; // im Speicher, solange das Fenster offen ist
let vorgangsordner = null;

/**
 * Speichert alle Dateien eines Vorgangs.
 * @param {string} ordnerName Name des Vorgangsordners
 * @param {{name:string,text:string,mime:string}[]} dateien
 * @param {{neuWaehlen?:boolean}} opts
 * @returns {Promise<string>} Beschreibung, wo gespeichert wurde
 */
export async function speichereVorgang(ordnerName, dateien, opts = {}) {
  if (ordnerMoeglich()) {
    if (!zielordner || opts.neuWaehlen) {
      zielordner = await window.showDirectoryPicker({ id: 'soll-blueprint', mode: 'readwrite' });
      vorgangsordner = null;
    }
    if (!vorgangsordner || vorgangsordner.name !== ordnerName) {
      vorgangsordner = await zielordner.getDirectoryHandle(ordnerName, { create: true });
    }
    for (const d of dateien) {
      const fh = await vorgangsordner.getFileHandle(d.name, { create: true });
      const w = await fh.createWritable();
      await w.write(new Blob([d.text], { type: d.mime }));
      await w.close();
    }
    return `Gespeichert im Ordner „${zielordner.name}/${ordnerName}“ (${dateien.length} Dateien).`;
  }
  for (const d of dateien) await speichereDatei(`${ordnerName}_${d.name}`, d.text, d.mime);
  return `Ordnerzugriff ist hier nicht verfügbar: ${dateien.length} Dateien wurden einzeln heruntergeladen (Präfix „${ordnerName}“). Bitte gemeinsam in einen Ordner je Vorgang legen.`;
}

/** Öffnet einen Vorgangsordner und liest vorgang.json. Ohne Ordnerzugriff: null. */
export async function oeffneVorgangsordner() {
  if (!ordnerMoeglich()) return null;
  const ordner = await window.showDirectoryPicker({ id: 'soll-blueprint', mode: 'readwrite' });
  let fh;
  try {
    fh = await ordner.getFileHandle('vorgang.json');
  } catch {
    throw new Error(`Im Ordner „${ordner.name}“ liegt keine vorgang.json. Bitte den Ordner eines Vorgangs wählen.`);
  }
  const daten = JSON.parse(await (await fh.getFile()).text());
  vorgangsordner = ordner;
  zielordner = null; // beim nächsten Speichern wird direkt in diesen Ordner geschrieben
  return { daten, ordner: ordner.name };
}

/** Nach dem Öffnen eines Ordners: weiter in denselben Ordner speichern. */
export async function speichereInGeoeffnetenOrdner(dateien) {
  if (!vorgangsordner || zielordner) return null;
  for (const d of dateien) {
    const fh = await vorgangsordner.getFileHandle(d.name, { create: true });
    const w = await fh.createWritable();
    await w.write(new Blob([d.text], { type: d.mime }));
    await w.close();
  }
  return `Gespeichert im Ordner „${vorgangsordner.name}“ (${dateien.length} Dateien).`;
}
