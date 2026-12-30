// Schritt 2: Sind alle Dateien da? Dann Bezahlseite bei Stripe öffnen
import { PRODUKTE } from '../../public/produkte.mjs';
import { bereit, laden, speichern, groesse, stimmt, json, fehler } from '../lib/speicher.mjs';
import { downloadSeite } from '../lib/beats.mjs';
import { schutz, lies } from '../lib/schutz.mjs';
import { stripe } from '../lib/stripe.mjs';

export default schutz(async req => {
  if (req.method !== 'POST') return fehler('Nur POST', 405);
  if (!bereit()) return fehler('Die Bestellung ist gerade nicht möglich. Schreib mir bitte per WhatsApp.', 503);
  const b = await lies(req); if (!b) return fehler('Ungültige Anfrage');
  if (!stimmt(b.id, 'kunde', b.u)) return fehler('Auftrag nicht gefunden.', 404);
  const a = await laden(`neu/${b.id}/auftrag.json`);
  if (!a) return fehler('Auftrag nicht gefunden oder abgelaufen.', 404);
  const da = await Promise.all(a.dateien.map(d => groesse(`neu/${a.id}/${d.key}`)));
  const fehlt = a.dateien.filter((d, i) => da[i] !== d.groesse).map(d => d.name);
  if (fehlt.length) return json({ fehler: `Nicht vollständig angekommen: ${fehlt.join(', ')}`, fehlt }, 409);

  const p = PRODUKTE[a.produkt], seite = new URL(req.url).origin;
  const name = a.produkt === 'beat' && a.titel ? `Beat: ${a.titel}` : p.name;
  const kunde = a.kunde || (await stripe('customers', { email: a.mail, name: a.name, metadata: { auftrag: a.id } }, `kunde-${a.id}`)).id;
  const s = {
    mode: 'payment', customer: kunde, locale: 'de', client_reference_id: a.id, metadata: { auftrag: a.id },
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: Math.round(p.preis * 100), product_data: { name, ...(p.zusatz ? { description: p.zusatz } : {}) } } }],
    payment_intent_data: { description: `${name} – ${a.name}`, statement_descriptor_suffix: 'OSKARSHOOTA', receipt_email: a.mail, metadata: { auftrag: a.id } },
    branding_settings: { display_name: 'oskarshoota', button_color: '#39ff14' },  // das Stripe-Konto gehört auch zum Big-Cartel-Shop
    success_url: a.produkt === 'beat' ? downloadSeite(seite, a.id) : `${seite}/danke.html?nr=${a.id}`, cancel_url: `${seite}/bestellen.html?produkt=${a.produkt}${a.beat ? `&beat=${a.beat}&titel=${encodeURIComponent(a.titel)}` : ''}&zurueck=1`,
  };
  // Karte bringt Apple Pay und Google Pay mit, customer_balance ist die Überweisung
  const arten = (process.env.ZAHLARTEN || 'card,paypal,klarna,customer_balance').split(',').map(x => x.trim());
  const ueberweisung = { payment_method_options: { customer_balance: { funding_type: 'bank_transfer', bank_transfer: { type: 'eu_bank_transfer', eu_bank_transfer: { country: 'DE' } } } } };
  let c;
  try { c = await stripe('checkout/sessions', { ...s, allowed_payment_method_types: arten, ...(arten.includes('customer_balance') ? ueberweisung : {}) }); }
  catch (e) { // z. B. Überweisung im Stripe-Konto noch nicht frei: dann alles nehmen, was dort eingeschaltet ist
    if (e.art !== 'invalid_request_error') throw e;
    console.error('Zahlungsarten:', e.message);
    c = await stripe('checkout/sessions', s);
  }
  await speichern(`neu/${a.id}/auftrag.json`, { ...a, kunde, sitzung: c.id });
  return json({ url: c.url });
});
export const config = { path: '/api/bezahlen', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
