// Kleiner S3-Client für Cloudflare R2: nur signierte Links (AWS Signature V4), keine Abhängigkeiten.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
const hmac = (k, s) => createHmac('sha256', k).update(s).digest();
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

export const bereit = () => ['R2_URL', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'STRIPE_SECRET_KEY'].every(n => process.env[n]);

// R2_URL = "S3 API" aus dem Cloudflare-Dashboard, z. B. https://<konto>.r2.cloudflarestorage.com/<bucket>
export function link(methode, key, { sekunden = 300, query = {}, header = {}, jetzt = new Date() } = {}) {
  const basis = new URL(process.env.R2_URL.trim().replace(/\/+$/, ''));
  const pfad = basis.pathname + '/' + key.split('/').map(enc).join('/');
  const zeit = jetzt.toISOString().replace(/[-:]|\.\d{3}/g, ''), tag = zeit.slice(0, 8), bereich = `${tag}/auto/s3/aws4_request`;
  const h = { host: basis.host, ...Object.fromEntries(Object.entries(header).map(([k, v]) => [k.toLowerCase(), v])) };
  const namen = Object.keys(h).sort();
  const q = { ...query, 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${process.env.R2_ACCESS_KEY_ID.trim()}/${bereich}`,
    'X-Amz-Date': zeit, 'X-Amz-Expires': String(sekunden), 'X-Amz-SignedHeaders': namen.join(';') };
  const qs = Object.keys(q).map(k => [enc(k), enc(q[k])]).sort((a, b) => a[0] < b[0] ? -1 : 1).map(p => p.join('=')).join('&');
  const anfrage = [methode, pfad, qs, ...namen.map(n => `${n}:${String(h[n]).trim()}`), '', namen.join(';'), 'UNSIGNED-PAYLOAD'].join('\n');
  const text = ['AWS4-HMAC-SHA256', zeit, bereich, createHash('sha256').update(anfrage).digest('hex')].join('\n');
  const schluessel = hmac(hmac(hmac(hmac('AWS4' + process.env.R2_SECRET_ACCESS_KEY.trim(), tag), 'auto'), 's3'), 'aws4_request');
  return `${basis.origin}${pfad}?${qs}&X-Amz-Signature=${hmac(schluessel, text).toString('hex')}`;
}
async function ruf(methode, key, { header = {}, body } = {}) {
  const r = await fetch(link(methode, key, { header }), { method: methode, headers: header, body });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Speicher ${methode} ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r;
}
export const speichern = (key, o) => ruf('PUT', key, { header: { 'content-type': 'application/json' }, body: JSON.stringify(o) });
export const laden = async key => { const r = await ruf('GET', key); return r && r.json(); };
export const groesse = async key => { const r = await ruf('HEAD', key); return r ? Number(r.headers.get('content-length')) : -1; };
export const loeschen = key => ruf('DELETE', key);
export async function kopieren(von, nach) {
  const bucket = new URL(process.env.R2_URL).pathname.replace(/\/+$/, '');
  const r = await ruf('PUT', nach, { header: { 'x-amz-copy-source': `${bucket}/${von.split('/').map(enc).join('/')}` } });
  const t = await r.text(); if (t.includes('<Error>')) throw new Error('Kopieren: ' + t.slice(0, 300));
}

// Auftragsnummer mit Unterschrift: nur wer den Link hat, kommt an den Auftrag
const geheim = zweck => createHash('sha256').update(`oskarshoota|${zweck}|${process.env.R2_SECRET_ACCESS_KEY.trim()}`).digest();
export const unterschrift = (id, zweck) => hmac(geheim(zweck), id).toString('hex').slice(0, 40);
export function stimmt(id, zweck, u) {
  if (!/^[a-z0-9-]{10,40}$/.test(id || '') || typeof u !== 'string') return false;
  const a = Buffer.from(unterschrift(id, zweck)), b = Buffer.from(u);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const fehler = (text, status = 400) => json({ fehler: text }, status);
