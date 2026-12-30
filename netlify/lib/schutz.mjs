// Schutz für alle Schnittstellen: keine internen Fehlertexte, keine fremden Seiten, kleine Anfragen, Tagesgrenzen
import { createHash } from 'node:crypto';
import { laden, speichern, unterschrift, fehler } from './speicher.mjs';

export const KOPF = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' };
export const schutz = fn => async (req, kontext) => {
  let r;
  try {
    const von = req.headers.get('origin'), fremd = req.headers.get('sec-fetch-site') === 'cross-site' || (von && von !== 'null' && von !== new URL(req.url).origin);
    if (req.method === 'POST' && fremd) r = fehler('Nicht erlaubt.', 403);
    else if (!['GET', 'HEAD', 'POST'].includes(req.method)) r = fehler('Nicht erlaubt.', 405);
    else r = await fn(req, kontext);
  } catch (e) { // Einzelheiten nur ins Protokoll, nie zum Besucher
    console.error(new URL(req.url).pathname, e);
    r = fehler('Das hat nicht geklappt. Versuch es bitte noch einmal oder schreib mir per WhatsApp.', 500);
  }
  for (const [k, v] of Object.entries(KOPF)) r.headers.set(k, v);
  return r;
};
// Nur ein JSON-Objekt bis 200 KB, sonst null
export async function lies(req, max = 200_000) {
  if (Number(req.headers.get('content-length')) > max) return null;
  try { const t = await req.text(), o = t.length <= max && JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; }
}
// Ohne Steuerzeichen und ohne unsichtbare Zeichen, die Text oder Dateinamen anders aussehen lassen
export const text = (v, max) => (['string', 'number'].includes(typeof v) ? String(v) : '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim().slice(0, max);
export const zeile = (v, max) => text(v, max * 2).replace(/\s+/g, ' ').slice(0, max);
export const istMail = m => /^[\p{L}\p{N}.!#$%&'*+/=?^_`{|}~-]+@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+[\p{L}]{2,}$/u.test(m);
// Fremder Text in E-Mails: Links bleiben lesbar, sind aber nicht mehr anklickbar
export const ohneLinks = t => t.replace(/:\/\//g, ': //').replace(/(?<![\p{L}\p{N}])((?:[\p{L}\p{N}-]+\.)+)(?=\p{L}{2,})/gu, m => m.replace(/\./g, '. '));

// Tagesgrenze: true, solange die Summe unter max bleibt. Liegt unter neu/ und löscht sich damit nach 14 Tagen selbst.
export async function erlaubt(was, max, menge = 1) {
  const tag = new Date().toISOString().slice(0, 10), key = `neu/_grenzen/${tag}/${unterschrift(`${tag}|${was}`, 'grenze')}.json`;
  const n = (await laden(key))?.n || 0;
  if (n + menge > max) return false;
  await speichern(key, { n: n + menge });
  return true;
}
export const ip = (req, kontext) => kontext?.ip || req.headers.get('x-nf-client-connection-ip') || 'unbekannt';
export const hash = s => `'sha256-${createHash('sha256').update(s.replace(/\r\n?/g, '\n')).digest('base64')}'`;
