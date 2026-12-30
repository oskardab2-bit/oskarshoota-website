// Stripe meldet die Zahlung: Dateien dauerhaft ablegen und Oskar Bescheid geben
import { PRODUKTE } from '../../public/produkte.mjs';
import { laden, speichern, kopieren, loeschen, groesse, unterschrift } from '../lib/speicher.mjs';
import { sende, melde } from '../lib/post.mjs';
import { bestaetigung } from '../lib/recht.mjs';
import { hatMp3, freiAb, downloadSeite } from '../lib/beats.mjs';
import { lizenzPdf, pdfName } from '../lib/lizenz.mjs';
import { schutz, ohneLinks } from '../lib/schutz.mjs';
import { pruefeWebhook } from '../lib/stripe.mjs';

export default schutz(async req => {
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
    if (s.amount_total !== Math.round(a.preis * 100) || (s.currency && s.currency !== 'eur')) { console.error('Betrag passt nicht', id, s.amount_total, s.currency); return new Response('Betrag passt nicht', { status: 400 }); }
    await Promise.all(a.dateien.map(async d => { if (await groesse(`bezahlt/${id}/${d.key}`) !== d.groesse) await kopieren(`neu/${id}/${d.key}`, `bezahlt/${id}/${d.key}`); }));
    a = { ...a, status: 'bezahlt', bezahlt: new Date(e.created * 1000).toISOString(), betrag: s.amount_total / 100 };
    await speichern(`bezahlt/${id}/auftrag.json`, a);
  }
  const seite = (process.env.URL || new URL(req.url).origin).replace(/\/$/, '');
  const beat = a.produkt === 'beat' && { link: downloadSeite(seite, id), ab: freiAb(a), da: await hatMp3(a) };
  if (!a.bestaetigt) { // Vertragsbestätigung mit AGB und Widerrufsbelehrung (§ 312f BGB)
    a.bestaetigt = await sende({ an: a.mail, ...bestaetigung(a, PRODUKTE[a.produkt], beat), ...(beat ? { anhang: [{ filename: pdfName(a), content: await lizenzPdf(a), contentType: 'application/pdf' }] } : {}) });
    await speichern(`bezahlt/${id}/auftrag.json`, a);
  }
  const ok = await melde(`Bezahlt: ${PRODUKTE[a.produkt].name} von ${ohneLinks(a.name)}`, { Angebot: PRODUKTE[a.produkt].name, Kunde: `${ohneLinks(a.name)}, ${a.mail}`, Betrag: `${a.betrag} €`, Dateien: String(a.dateien.length),
    Beginn: beat ? !beat.da ? `ACHTUNG: Zu „${a.titel}“ fehlt die mp3. Lade sie über den Auftrag hoch, dann kann der Kunde sie herunterladen.` : a.sofort ? `„${a.titel}“: mp3 und Lizenz gehen automatisch raus. Du musst nichts tun.` : `„${a.titel}“: Der Download wird nach der Widerrufsfrist automatisch frei. Du musst nichts tun.` : a.sofort ? 'Du darfst sofort anfangen.' : 'ACHTUNG: erst nach Ablauf der 14-tägigen Widerrufsfrist anfangen.',
    Bestätigung: a.bestaetigt ? 'Ging automatisch an den Kunden.' : 'ACHTUNG: Ging nicht automatisch raus. Text auf der Auftragsseite kopieren und dem Kunden schicken, bevor du anfängst.',
    Auftrag: `${seite}/api/auftrag?id=${id}&u=${unterschrift(id, 'oskar')}` });
  if (!ok) return new Response('Benachrichtigung fehlgeschlagen', { status: 500 });  // Stripe versucht es dann wieder
  await speichern(`bezahlt/${id}/auftrag.json`, { ...a, gemeldet: new Date().toISOString() });
  await Promise.allSettled([...a.dateien.map(d => d.key), 'auftrag.json'].map(k => loeschen(`neu/${id}/${k}`)));
  return new Response('ok');
});
export const config = { path: '/api/stripe-webhook' };
