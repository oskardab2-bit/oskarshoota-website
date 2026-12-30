// node test/test.mjs : spielt Bestellung, Upload, Zahlung, Benachrichtigung und Download durch
process.env.PORT = '8141';
const { B, server, speicher, stripeRufe, meldungen, schalter, webhook } = await import('./lokal.mjs');
const { PRODUKTE } = await import('../public/produkte.mjs'); const { readFile } = await import('node:fs/promises');
let schlecht = 0; const ok = (b, n) => { console.log((b ? 'OK    ' : 'FAIL  ') + n); if (!b) schlecht++; };
const post = async (p, o) => { const r = await fetch(B + p, { method: 'POST', body: JSON.stringify(o) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
const log = console.error; console.error = () => {};
const basis = { produkt: 'mix', name: 'Test <b>Kunde</b>', mail: 'kunde@example.com', bemerkungen: 'Zeile 1\nZeile 2 <script>alert(1)</script>', wunsch: 'warm & laut' };
const dat = n => Array.from({ length: n }, (_, i) => ({ name: `Spur ${i + 1} – Käse ß.wav`, groesse: 1000 + i }));
const voll = async (o, n) => { const r = await post('/api/auftrag-start', { ...basis, ...o, dateien: dat(n) }); for (const [i, u] of (r.j.uploads || []).entries()) { const p = await fetch(u, { method: 'PUT', body: Buffer.alloc(1000 + i, i), headers: { 'content-type': 'application/octet-stream' } }); if (p.status !== 200) throw Error('PUT ' + p.status); } return r.j; };

// Eingaben
const nein = async (o, n, st = 400) => { const r = await post('/api/auftrag-start', { ...basis, dateien: dat(1), ...o }); ok(r.s === st && r.j.fehler, `abgelehnt: ${n}  [${r.j.fehler}]`); };
await nein({ produkt: 'gratis' }, 'unbekanntes Angebot'); await nein({ produkt: '__proto__' }, 'Trick beim Angebot'); await nein({ name: ' ' }, 'ohne Namen'); await nein({ mail: 'abc' }, 'falsche E-Mail');
await nein({ bemerkungen: 'x\n'.repeat(500) + 'x' }, '501 Zeilen'); await nein({ dateien: dat(26) }, '26 Dateien'); await nein({ dateien: [{ name: 'virus.exe', groesse: 5 }] }, 'keine Audiodatei');
await nein({ dateien: [{ name: 'a.wav', groesse: 0 }] }, 'leere Datei'); await nein({ dateien: [{ name: 'a.wav', groesse: 501 * 1048576 }] }, '501 MB'); await nein({ dateien: Array.from({ length: 7 }, (_, i) => ({ name: i + '.wav', groesse: 499 * 1048576 })) }, 'über 3 GB');
await nein({ dateien: [] }, 'Mix ohne Dateien und ohne Link'); await nein({ dateilink: 'javascript:alert(1)' }, 'gefährlicher Link'); await nein({ produkt: 'beat' }, 'Dateien bei Beat');
ok((await post('/api/auftrag-start', { ...basis, bemerkungen: Array(500).fill('x').join('\n'), dateien: dat(25) })).j.uploads?.length === 25, '500 Zeilen und 25 Dateien gehen');
ok((await post('/api/auftrag-start', { ...basis, dateien: [], dateilink: 'https://we.tl/x' })).s === 200, 'Mix mit Link statt Dateien geht');

// Upload und Bezahlung
const halb = (await post('/api/auftrag-start', { ...basis, dateien: dat(2) })).j; let r = await post('/api/bezahlen', { id: halb.id, u: halb.u });
ok(r.s === 409 && r.j.fehlt.length === 2, 'keine Bezahlung, solange Dateien fehlen');
ok((await fetch(halb.uploads[0].replace('01-', '09-'), { method: 'PUT', body: 'x', headers: { 'content-type': 'application/octet-stream' } })).status === 403, 'Upload-Link gilt nur für diese eine Datei');
const a = await voll({}, 25); ok((await post('/api/bezahlen', { id: a.id, u: 'f'.repeat(40) })).s === 404, 'fremder Auftrag nicht abrufbar');
r = await post('/api/bezahlen', { id: a.id, u: a.u, preis: 1 }); const s = stripeRufe.at(-1).p;
ok(r.s === 200 && r.j.url.includes('/kasse'), 'Bezahlseite öffnet sich'); ok(s['line_items[0][price_data][unit_amount]'] === '10000' && s['line_items[0][price_data][currency]'] === 'eur', 'Preis kommt vom Server: 100 €');
ok(['card', 'paypal', 'klarna', 'customer_balance'].every((z, i) => s[`allowed_payment_method_types[${i}]`] === z) && s['payment_method_options[customer_balance][bank_transfer][eu_bank_transfer][country]'] === 'DE', 'Karte/Apple Pay, PayPal, Klarna, Überweisung angefragt');
ok(s['branding_settings[display_name]'] === 'oskarshoota', 'an der Kasse steht oskarshoota'); ok(s['payment_intent_data[receipt_email]'] === 'kunde@example.com', 'Kunde bekommt einen Beleg per E-Mail');
schalter.ablehnen = 'payment_method_options'; r = await post('/api/bezahlen', { id: a.id, u: a.u }); schalter.ablehnen = '';
ok(r.s === 200 && !stripeRufe.at(-1).p['allowed_payment_method_types[0]'], 'Überweisung noch nicht frei: Bezahlen geht trotzdem'); ok(stripeRufe.filter(x => x.pfad === 'customers').length === 1, 'Kunde nur einmal angelegt');

// Zahlung gemeldet
const sitz = { ...s, id: 'cs_1' }; ok((await webhook(sitz, undefined, undefined, { geheim: 'falsch' })).status === 400 && !meldungen.length, 'gefälschte Zahlungsmeldung abgelehnt');
ok((await webhook(sitz, undefined, undefined, { t: 1000 })).status === 400, 'alte Zahlungsmeldung abgelehnt');
await webhook(sitz, 'checkout.session.completed', 'unpaid'); ok(!meldungen.length, 'Überweisung gewählt, aber noch kein Geld: keine Meldung');
schalter.meldungKaputt = true; ok((await webhook(sitz, 'checkout.session.async_payment_succeeded')).status === 500, 'Benachrichtigung kaputt: Stripe soll es wieder versuchen'); schalter.meldungKaputt = false;
ok((await webhook(sitz, 'checkout.session.async_payment_succeeded')).status === 200 && meldungen.length === 1, 'Geld da: Oskar bekommt eine Meldung'); await webhook(sitz); ok(meldungen.length === 1, 'doppelte Meldung wird erkannt');
ok([...speicher.keys()].filter(k => k.startsWith(`bezahlt/${a.id}`)).length === 26 && ![...speicher.keys()].some(k => k.startsWith(`neu/${a.id}`)), '25 Dateien und Angaben dauerhaft abgelegt');

// Seite für Oskar
const m = meldungen[0]; const seite = await (await fetch(m.Auftrag)).text(); ok(seite.includes('Zeile 2 &#60;script&#62;') && !seite.includes('<script>alert(1)') && !seite.includes('<b>Kunde'), 'Auftragsseite zeigt Text sicher an');
const links = [...seite.matchAll(/class="d" href="([^"]+)"/g)].map(x => x[1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c))); const d = await fetch(links[24]); const inhalt = Buffer.from(await d.arrayBuffer());
ok(links.length === 25 && inhalt.equals(Buffer.alloc(1024, 24)) && decodeURIComponent(d.headers.get('content-disposition')).includes('Spur 25 – Käse ß.wav'), 'Download liefert die Originaldatei mit Originalnamen');
ok((await fetch(m.Auftrag.slice(0, -1) + (m.Auftrag.endsWith('0') ? '1' : '0'))).status === 404 && (await fetch(`${B}/api/auftrag?id=${a.id}&u=${a.u}`)).status === 404, 'Auftragsseite nur mit Oskars Link');
const k = process.env.STRIPE_SECRET_KEY; delete process.env.STRIPE_SECRET_KEY; await nein({}, 'Konten noch nicht verbunden', 503); process.env.STRIPE_SECRET_KEY = k;

// Startseite und Bestellseite zeigen dieselben Preise
const idx = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
for (const [id, p] of Object.entries(PRODUKTE)) if (id !== 'test') ok(id === 'beat' ? idx.includes(`<div class="price">${p.preis} €`) : new RegExp(`id:'${id}',n:'[^']+',p:${p.preis},`).test(idx), `Preis auf der Startseite stimmt: ${p.name} ${p.preis} €`);
console.error = log; console.log(schlecht ? `FEHLER: ${schlecht}` : 'ALLES OK'); server.close(); server.closeAllConnections(); process.exitCode = schlecht ? 1 : 0;
