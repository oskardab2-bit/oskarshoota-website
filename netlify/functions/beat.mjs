// Gekaufter Beat: Stand abfragen, mp3 und Lizenz herunterladen. Nur mit dem Link aus der Bestellung.
import { laden, link, stimmt, json, fehler } from '../lib/speicher.mjs';
import { mp3, hatMp3, freiAb } from '../lib/beats.mjs';
import { lizenzPdf, pdfName } from '../lib/lizenz.mjs';
const kopf = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' };
const anhang = n => `attachment; filename*=UTF-8''${encodeURIComponent(n)}`;
export default async req => {
  const q = new URL(req.url).searchParams, id = q.get('id');
  if (!stimmt(id, 'beat', q.get('u'))) return fehler('Diesen Download gibt es nicht.', 404);
  const a = await laden(`bezahlt/${id}/auftrag.json`);
  if (!a) return json({ stand: await laden(`neu/${id}/auftrag.json`) ? 'wartet' : 'weg' });
  if (a.produkt !== 'beat') return fehler('Diesen Download gibt es nicht.', 404);
  if (q.get('datei') === 'lizenz') return new Response(await lizenzPdf(a), { headers: { ...kopf, 'content-type': 'application/pdf', 'content-disposition': anhang(pdfName(a)) } });
  const ab = freiAb(a), stand = ab > new Date() ? 'spaeter' : await hatMp3(a) ? 'frei' : 'fehlt';
  if (q.get('datei') !== 'mp3') return json({ stand, titel: a.titel, ab });
  if (stand !== 'frei') return fehler('Der Download ist noch nicht frei.', 409);
  return new Response(null, { status: 302, headers: { ...kopf, location: link('GET', mp3(a.beat), { sekunden: 3600, query: { 'response-content-disposition': anhang(`${a.titel.replace(/[\\/:*?"<>|]/g, '')} (prod. oskarshoota).mp3`) } }) } });
};
export const config = { path: '/api/beat', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
