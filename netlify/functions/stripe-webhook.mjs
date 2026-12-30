// Stripe meldet die Zahlung: Dateien dauerhaft ablegen und Oskar Bescheid geben
import { PRODUKTE } from '../../public/produkte.mjs';
import { laden, speichern, kopieren, loeschen, groesse, unterschrift } from '../lib/speicher.mjs';
import { pruefeWebhook } from '../lib/stripe.mjs';

export default async req => {
  const text = await req.text(), geheim = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!geheim || !pruefeWebhook(text, req.headers.get('stripe-signature'), geheim)) return new Response('Unterschrift falsch', { status: 400 });
  const e = JSON.parse(text), s = e.data?.object, id = s?.metadata?.auftrag;
  // Bei Überweisung kommt "completed" sofort, bezahlt ist erst "async_payment_succeeded"
  if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(e.type) || s.payment_status !== 'paid' || !/^[a-z0-9-]{10,40}$/.test(id || '')) return new Response('ok');
  let a = await laden(`bezahlt/${id}/auftrag.json`);
  if (a?.gemeldet) return new Response('schon erledigt');
  if (!a) {
    a = await laden(`neu/${id}/auftrag.json`);
    if (!a) return new Response('Auftrag fehlt', { status: 500 });
    await Promise.all(a.dateien.map(async d => { if (await groesse(`bezahlt/${id}/${d.key}`) !== d.groesse) await kopieren(`neu/${id}/${d.key}`, `bezahlt/${id}/${d.key}`); }));
    a = { ...a, status: 'bezahlt', bezahlt: new Date(e.created * 1000).toISOString(), betrag: s.amount_total / 100 };
    await speichern(`bezahlt/${id}/auftrag.json`, a);
  }
  const seite = (process.env.URL || new URL(req.url).origin).replace(/\/$/, '');
  const r = await fetch(seite + '/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({
    'form-name': 'auftrag', subject: `Bezahlt: ${PRODUKTE[a.produkt].name} von ${a.name}`, Angebot: PRODUKTE[a.produkt].name, Kunde: a.name, Betrag: `${a.betrag} €`,
    Dateien: String(a.dateien.length), Auftrag: `${seite}/api/auftrag?id=${id}&u=${unterschrift(id, 'oskar')}` }) });
  if (!r.ok) return new Response('Benachrichtigung fehlgeschlagen', { status: 500 });  // Stripe versucht es dann wieder
  await speichern(`bezahlt/${id}/auftrag.json`, { ...a, gemeldet: new Date().toISOString() });
  await Promise.allSettled([...a.dateien.map(d => d.key), 'auftrag.json'].map(k => loeschen(`neu/${id}/${k}`)));
  return new Response('ok');
};
export const config = { path: '/api/stripe-webhook' };
