// Eine Liste für Bestellseite und Server. Der Server nimmt den Preis immer von hier, nie vom Browser.
export const PRODUKTE = {
  session3: { name: 'Studio Session 3 Stunden', preis: 100, termin: true },
  session6: { name: 'Studio Session 6 Stunden', preis: 185, termin: true },
  session9: { name: 'Studio Session 9 Stunden', preis: 250, termin: true },
  mix:      { name: 'Mix & Master', zusatz: '1 Track', preis: 100, stems: true },
  podcast:  { name: 'Podcast', preis: 100, termin: true },
  beat:     { name: 'Beat', zusatz: 'Normal License (mp3)', preis: 20, ohneDateien: true },
  test:     { name: 'Testkauf', zusatz: 'nur zum Prüfen, nirgends verlinkt', preis: 1, stems: true },
};
export const MAX_DATEIEN = 25;
export const MAX_ZEILEN = 500;
export const MAX_ZEICHEN = 20000;
export const MAX_DATEI = 500 * 1024 * 1024;        // je Datei
export const MAX_GESAMT = 3 * 1024 * 1024 * 1024;  // je Auftrag
export const ENDUNGEN = ['wav', 'aif', 'aiff', 'flac', 'mp3', 'm4a', 'aac', 'ogg'];
export const endung = n => (/\.([a-z0-9]+)$/i.exec(n) || [])[1]?.toLowerCase() || '';
export const zeilen = t => t === '' ? 0 : t.split('\n').length;
