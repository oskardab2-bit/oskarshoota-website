import { createHmac, timingSafeEqual } from 'node:crypto';
const flach = (o, vor = '') => Object.entries(o).flatMap(([k, v]) => {
  const n = vor ? `${vor}[${k}]` : k;
  return v === undefined || v === null ? [] : typeof v === 'object' ? flach(v, n) : [[n, String(v)]];
});
export async function stripe(pfad, daten, schluessel) {
  const r = await fetch((process.env.STRIPE_API || 'https://api.stripe.com') + '/v1/' + pfad, {
    method: 'POST', body: new URLSearchParams(flach(daten)),
    headers: { 'stripe-version': '2026-12-16.endive', authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY.trim(), ...(schluessel ? { 'idempotency-key': schluessel } : {}) },
  });
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(`Stripe ${r.status}: ${j.error?.message}`), { art: j.error?.type, feld: j.error?.param });
  return j;
}
export function pruefeWebhook(text, kopf, geheim, jetzt = Date.now()) {
  const teile = (kopf || '').split(',').map(t => t.split('='));
  const t = teile.find(p => p[0] === 't')?.[1];
  if (!t || Math.abs(jetzt / 1000 - Number(t)) > 300) return false;
  const soll = createHmac('sha256', geheim).update(`${t}.${text}`).digest();
  return teile.filter(p => p[0] === 'v1').some(p => { const b = Buffer.from(p[1] || '', 'hex'); return b.length === soll.length && timingSafeEqual(b, soll); });
}
