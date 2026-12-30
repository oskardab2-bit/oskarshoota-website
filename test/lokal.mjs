// Lokale Vorschau ohne Konten: Website + Funktionen + nachgebauter Speicher + nachgebautes Stripe.  node test/lokal.mjs  -> http://localhost:8140
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { createHmac } from 'node:crypto'; import { extname } from 'node:path';
export const PORT = Number(process.env.PORT || 8140), B = `http://localhost:${PORT}`;
Object.assign(process.env, { R2_URL: `${B}/s3/stems`, R2_ACCESS_KEY_ID: 'testkey', R2_SECRET_ACCESS_KEY: 'testsecret', STRIPE_SECRET_KEY: 'sk_test_lokal', STRIPE_WEBHOOK_SECRET: 'whsec_lokal', STRIPE_API: `${B}/stripe`, URL: B });
const { link } = await import('../netlify/lib/speicher.mjs');
export const speicher = new Map(), stripeRufe = [], meldungen = [], schalter = { putFehler: 0, ablehnen: '', meldungKaputt: false };
const fns = []; for (const n of ['auftrag-start', 'bezahlen', 'stripe-webhook', 'auftrag', 'widerruf', 'beat', 'beats']) { const m = await import(`../netlify/functions/${n}.mjs`); fns.push([m.config.path, m.default]); }
export async function webhook(sitzung, typ = 'checkout.session.completed', status = 'paid', { geheim = 'whsec_lokal', t = Math.floor(Date.now() / 1000) } = {}) {
  const text = JSON.stringify({ type: typ, created: t, data: { object: { id: sitzung.id, payment_status: status, amount_total: Number(sitzung['line_items[0][price_data][unit_amount]']), metadata: { auftrag: sitzung['metadata[auftrag]'] } } } });
  return fetch(`${B}/api/stripe-webhook`, { method: 'POST', body: text, headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', geheim).update(`${t}.${text}`).digest('hex')}` } });
}
const s3 = (req, u, body, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'PUT,GET' };
  if (req.method === 'OPTIONS') return res.writeHead(200, cors).end();
  const q = Object.fromEntries(u.searchParams), key = decodeURIComponent(u.pathname.replace('/s3/stems/', '')), d = q['X-Amz-Date'];
  const extra = Object.fromEntries(Object.entries(q).filter(([k]) => !k.startsWith('X-Amz')));
  const kopf = Object.fromEntries((q['X-Amz-SignedHeaders'] || '').split(';').filter(h => h !== 'host').map(h => [h, req.headers[h]]));
  const soll = d && link(req.method, key, { sekunden: q['X-Amz-Expires'], query: extra, header: kopf, jetzt: new Date(d.replace(/(....)(..)(..)T(..)(..)(..)Z/, '$1-$2-$3T$4:$5:$6Z')) });
  if (!soll || new URL(soll).searchParams.get('X-Amz-Signature') !== q['X-Amz-Signature']) return res.writeHead(403, cors).end('SignatureDoesNotMatch');
  if (req.method === 'PUT') {
    if (schalter.putFehler > 0 && !key.endsWith('.json')) { schalter.putFehler--; return res.writeHead(500, cors).end(); }
    const von = req.headers['x-amz-copy-source'];
    speicher.set(key, von ? speicher.get(decodeURIComponent(von).replace('/stems/', '').replace('s3', '')) ?? speicher.get(decodeURIComponent(von).split('/stems/')[1]) : body);
    return res.writeHead(200, cors).end(von ? '<CopyObjectResult/>' : '');
  }
  if (req.method === 'DELETE') { speicher.delete(key); return res.writeHead(204, cors).end(); }
  const o = speicher.get(key); if (!o) return res.writeHead(404, cors).end();
  res.writeHead(200, { ...cors, 'content-length': o.length, ...(extra['response-content-disposition'] ? { 'content-disposition': extra['response-content-disposition'] } : {}) }).end(req.method === 'HEAD' ? undefined : o);
};
export const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, B), teile = []; for await (const c of req) teile.push(c); const body = Buffer.concat(teile);
    if (u.pathname.startsWith('/s3/')) return s3(req, u, body, res);
    if (u.pathname.startsWith('/stripe/v1/')) {
      const p = Object.fromEntries(new URLSearchParams(body.toString())); const pfad = u.pathname.slice(11); stripeRufe.push({ pfad, p, kopf: req.headers });
      if (schalter.ablehnen && Object.keys(p).some(k => k.startsWith(schalter.ablehnen))) return res.writeHead(400).end(JSON.stringify({ error: { type: 'invalid_request_error', message: 'nicht freigeschaltet' } }));
      const id = pfad === 'customers' ? 'cus_1' : 'cs_' + stripeRufe.length;
      return res.end(JSON.stringify({ id, url: `${B}/kasse?s=${id}` }));
    }
    if (u.pathname === '/kasse') return res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }).end('<h1>Nachgebaute Stripe-Kasse</h1><p>Apple Pay, PayPal, Klarna, Karte, Überweisung</p>');
    const fn = fns.find(f => f[0] === u.pathname);
    if (fn) { const r = await fn[1](new Request(u, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body })); return res.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer())); }
    if (req.method === 'POST' && u.pathname === '/') { if (schalter.meldungKaputt) return res.writeHead(500).end(); meldungen.push(Object.fromEntries(new URLSearchParams(body.toString()))); return res.end('ok'); }
    const f = u.pathname === '/' ? '/index.html' : u.pathname; if (f.includes('..')) return res.writeHead(400).end();
    const typ = { '.html': 'text/html;charset=utf-8', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }[extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': typ }).end(await readFile(new URL('../public' + f, import.meta.url)));
  } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(e.code === 'ENOENT' ? 404 : 500); res.end(); }
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r)); console.log(B);
