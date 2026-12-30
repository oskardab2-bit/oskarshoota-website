// Schritt 1: Angaben prüfen, Auftrag anlegen, Upload-Links für die Audiodateien ausgeben
import { randomUUID } from 'node:crypto';
import { PRODUKTE, MAX_DATEIEN, MAX_ZEILEN, MAX_ZEICHEN, MAX_DATEI, MAX_GESAMT, ENDUNGEN, endung, zeilen, FRIST_TAGE } from '../../public/produkte.mjs';
import { STAND } from '../lib/recht.mjs';
import { beatListe } from '../lib/beats.mjs';
import { bereit, link, speichern, unterschrift, json, fehler } from '../lib/speicher.mjs';
import { schutz, lies, text, zeile, istMail, erlaubt, ip } from '../lib/schutz.mjs';

const GB = 1024 ** 3, PRO_BESUCHER = 12 * GB, PRO_TAG = 80 * GB; // Upload-Grenzen, damit niemand den Speicher vollmacht
const url = v => { const t = text(v, 500); if (!t) return ''; try { return ['http:', 'https:'].includes(new URL(t).protocol) ? t : null; } catch { return null; } };

export default schutz(async (req, kontext) => {
  if (req.method !== 'POST') return fehler('Nur POST', 405);
  if (!bereit()) return fehler('Die Bestellung ist gerade nicht möglich. Schreib mir bitte per WhatsApp.', 503);
  const b = await lies(req); if (!b) return fehler('Ungültige Anfrage');
  const p = Object.hasOwn(PRODUKTE, b.produkt) ? PRODUKTE[b.produkt] : null;
  if (!p) return fehler('Dieses Angebot gibt es nicht.');
  const a = { produkt: b.produkt, name: zeile(b.name, 120), mail: text(b.mail, 200), telefon: zeile(b.telefon, 60), titel: zeile(b.titel, 200),
    termin: /^\d{4}-\d{2}-\d{2}$/.test(b.termin || '') ? b.termin : '', referenz: url(b.referenz), dateilink: url(b.dateilink) };
  if (b.agb !== true) return fehler('Bitte akzeptiere die AGB und bestätige, dass du die Widerrufsbelehrung gelesen hast.');
  a.sofort = b.sofort === true;
  if (!a.name) return fehler('Bitte gib deinen Namen an.');
  if (!istMail(a.mail)) return fehler('Bitte gib eine gültige E-Mail-Adresse an.');
  if (a.referenz === null || a.dateilink === null) return fehler('Links müssen mit https:// beginnen.');
  if (p.termin && !a.sofort && (!a.termin || (new Date(a.termin) - Date.now()) / 864e5 < FRIST_TAGE)) return fehler('Dein Wunschtermin liegt noch in der Widerrufsfrist. Setz bitte auch den zweiten Haken oder wähle einen späteren Termin.');
  for (const f of ['bemerkungen', 'wunsch']) {
    const t = text(b[f], MAX_ZEICHEN + 1);
    if (zeilen(t) > MAX_ZEILEN || t.length > MAX_ZEICHEN) return fehler(`Der Text ist zu lang. Möglich sind ${MAX_ZEILEN} Zeilen.`);
    a[f] = t;
  }
  if (b.produkt === 'beat') { // Titel und Nummer kommen von der Startseite, nicht vom Browser: sie stehen in der Lizenz
    const beat = await beatListe(new URL(req.url).origin).then(l => l.find(x => x.id === b.beat) || l.find(x => x.titel === a.titel));
    if (!beat) return fehler('Diesen Beat gibt es nicht mehr. Bitte wähle ihn auf der Startseite neu aus.');
    a.beat = beat.id; a.titel = beat.titel;
  }
  const roh = Array.isArray(b.dateien) ? b.dateien : [];
  if (p.ohneDateien && roh.length) return fehler('Hier sind keine Dateien nötig.');
  if (roh.length > MAX_DATEIEN) return fehler(`Möglich sind höchstens ${MAX_DATEIEN} Audiodateien.`);
  if (p.stems && !roh.length && !a.dateilink) return fehler('Bitte lade deine Audiodateien hoch oder gib einen Link dazu an.');
  const id = `${new Date().toISOString().slice(0, 10)}-${randomUUID().slice(0, 13)}`;
  let summe = 0; const dateien = [];
  for (const [i, d] of roh.entries()) {
    const name = zeile(d?.name, 180).replace(/[\\/]/g, '-'), g = Number(d?.groesse);
    if (!ENDUNGEN.includes(endung(name))) return fehler(`„${name}“ ist keine unterstützte Audiodatei.`);
    if (!Number.isInteger(g) || g <= 0) return fehler(`„${name}“ ist leer.`);
    if (g > MAX_DATEI) return fehler(`„${name}“ ist größer als 500 MB.`);
    summe += g;
    dateien.push({ name, groesse: g, key: `${String(i + 1).padStart(2, '0')}-${name.normalize('NFKD').replace(/[^\w.-]+/g, '_').slice(-100)}` });
  }
  if (summe > MAX_GESAMT) return fehler('Zusammen sind höchstens 3 GB möglich. Schick mir größere Projekte bitte als Link.');
  if (summe && !(await erlaubt(`hoch|${ip(req, kontext)}`, PRO_BESUCHER, summe) && await erlaubt('hoch', PRO_TAG, summe))) return fehler('Für heute sind keine weiteren Uploads möglich. Gib deine Dateien bitte als Link an, zum Beispiel über WeTransfer.', 429);
  await speichern(`neu/${id}/auftrag.json`, { id, ...a, preis: p.preis, dateien, agbStand: STAND, angelegt: new Date().toISOString(), status: 'offen' });
  return json({ id, u: unterschrift(id, 'kunde'), uploads: dateien.map(d => link('PUT', `neu/${id}/${d.key}`, { sekunden: 12 * 3600, header: { 'content-type': 'application/octet-stream', 'content-length': String(d.groesse) } })) });
});
export const config = { path: '/api/auftrag-start', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
