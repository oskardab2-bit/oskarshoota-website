// node test/test.mjs : spielt Bestellung, Upload, Zahlung, Benachrichtigung und Download durch
process.env.PORT = '8141';
const net = await import('node:net'); const mails = [], meldungen = []; let kundeWeg = false; // Mails an Oskar mit einer Meldung landen in meldungen
const ablegen = m => { const t = lesen(m); if (/^To: oskar@example\.com/m.test(m) && /^(Angebot|Name): /.test(t)) meldungen.push(Object.fromEntries(t.trim().split('\n\n').map(z => { const i = z.indexOf(': '); return [z.slice(0, i), z.slice(i + 2)]; }))); else mails.push(m); };
const smtp = net.createServer(c => { let puffer = '', daten = false; c.write('220 test\r\n'); c.on('error', () => {}); c.on('data', d => { puffer += d; for (;;) {
  if (daten) { const i = puffer.indexOf('\r\n.\r\n'); if (i < 0) return; ablegen(puffer.slice(0, i)); puffer = puffer.slice(i + 5); daten = false; c.write('250 ok\r\n'); continue; }
  const i = puffer.indexOf('\r\n'); if (i < 0) return; const z = puffer.slice(0, i).toUpperCase(); puffer = puffer.slice(i + 2);
  if (z.startsWith('DATA')) { daten = true; c.write('354 los\r\n'); } else c.write(kundeWeg && z.startsWith('RCPT') && z.includes('KUNDE@') ? '550 gibt es nicht\r\n' : z.startsWith('QUIT') ? '221 tschau\r\n' : '250 ok\r\n'); } }); });
await new Promise(r => smtp.listen(8142, '127.0.0.1', r)); const mailAn = () => Object.assign(process.env, { MAIL_USER: 'oskar@example.com', MAIL_APP_PASSWORT: 'x', MAIL_SERVER: '{"host":"127.0.0.1","port":8142,"ignoreTLS":true}' });
const lesen = m => { const [k, ...r] = m.split('\r\n\r\n'), t = r.join('\r\n\r\n'); return /base64/i.test(k) ? Buffer.from(t, 'base64').toString() : Buffer.from(t.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8').replace(/\r\n/g, '\n'); };
const { B, server, speicher, stripeRufe, schalter, webhook } = await import('./lokal.mjs');
const { PRODUKTE } = await import('../public/produkte.mjs'); const { readFile } = await import('node:fs/promises');
let schlecht = 0; const ok = (b, n) => { console.log((b ? 'OK    ' : 'FAIL  ') + n); if (!b) schlecht++; };
const post = async (p, o) => { const r = await fetch(B + p, { method: 'POST', body: JSON.stringify(o) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
const log = console.error; console.error = () => {};
const basis = { agb: true, sofort: true, produkt: 'mix', name: 'Test <b>Kunde</b>', mail: 'kunde@example.com', bemerkungen: 'Zeile 1\nZeile 2 <script>alert(1)</script>', wunsch: 'warm & laut' };
const dat = n => Array.from({ length: n }, (_, i) => ({ name: `Spur ${i + 1} – Käse ß.wav`, groesse: 1000 + i }));
const voll = async (o, n) => { const r = await post('/api/auftrag-start', { ...basis, ...o, dateien: dat(n) }); for (const [i, u] of (r.j.uploads || []).entries()) { const p = await fetch(u, { method: 'PUT', body: Buffer.alloc(1000 + i, i), headers: { 'content-type': 'application/octet-stream' } }); if (p.status !== 200) throw Error('PUT ' + p.status); } return r.j; };

// Eingaben
const nein = async (o, n, st = 400) => { const r = await post('/api/auftrag-start', { ...basis, dateien: dat(1), ...o }); ok(r.s === st && r.j.fehler, `abgelehnt: ${n}  [${r.j.fehler}]`); };
await nein({ agb: false }, 'ohne AGB'); await nein({ produkt: 'session3', sofort: false, termin: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10) }, 'Termin in der Widerrufsfrist ohne Zustimmung');
ok((await post('/api/auftrag-start', { ...basis, produkt: 'session3', sofort: false, termin: new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10), dateien: [] })).s === 200, 'Termin nach der Widerrufsfrist geht ohne Zustimmung');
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
ok((await webhook(sitz, 'checkout.session.async_payment_succeeded')).status === 500, 'Benachrichtigung kaputt: Stripe soll es wieder versuchen'); mailAn(); kundeWeg = true;
ok((await webhook(sitz, 'checkout.session.async_payment_succeeded')).status === 200 && meldungen.length === 1, 'Geld da: Oskar bekommt eine Meldung'); await webhook(sitz); ok(meldungen.length === 1, 'doppelte Meldung wird erkannt');
ok(meldungen[0].Bestätigung.startsWith('ACHTUNG') && meldungen[0].Beginn === 'Du darfst sofort anfangen.', 'E-Mail an Kunden abgelehnt: Oskar wird erinnert, die Bestätigung selbst zu schicken'); kundeWeg = false; mails.length = 0;
ok([...speicher.keys()].filter(k => k.startsWith(`bezahlt/${a.id}`)).length === 26 && ![...speicher.keys()].some(k => k.startsWith(`neu/${a.id}`)), '25 Dateien und Angaben dauerhaft abgelegt');

// Seite für Oskar
const m = meldungen[0]; const seite = await (await fetch(m.Auftrag)).text(); ok(seite.includes('Zeile 2 &#60;script&#62;') && !seite.includes('<script>alert(1)') && !seite.includes('<b>Kunde'), 'Auftragsseite zeigt Text sicher an');
const links = [...seite.matchAll(/class="d" href="([^"]+)"/g)].map(x => x[1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c))); const d = await fetch(links[24]); const inhalt = Buffer.from(await d.arrayBuffer());
ok(links.length === 25 && inhalt.equals(Buffer.alloc(1024, 24)) && decodeURIComponent(d.headers.get('content-disposition')).includes('Spur 25 – Käse ß.wav'), 'Download liefert die Originaldatei mit Originalnamen');
ok((await fetch(m.Auftrag.slice(0, -1) + (m.Auftrag.endsWith('0') ? '1' : '0'))).status === 404 && (await fetch(`${B}/api/auftrag?id=${a.id}&u=${a.u}`)).status === 404, 'Auftragsseite nur mit Oskars Link');
ok(seite.includes('Text kopieren') && seite.includes('Vertragsbestätigung'), 'Auftragsseite bietet die Bestätigung zum Kopieren an');
// Mit E-Mail-Zugang
mailAn(); const c = await voll({ sofort: false }, 1); await post('/api/bezahlen', { id: c.id, u: c.u }); const s2 = stripeRufe.at(-1).p; ok(s2.success_url.endsWith(`danke.html?nr=${c.id}`), 'Dankeseite bekommt die Auftragsnummer');
await webhook(s2); const vm = lesen(mails[0] || ''); ok(mails.length === 1 && /To: kunde@example\.com/.test(mails[0]) && vm.includes(c.id) && vm.includes('Gesamtpreis: 100 €') && vm.includes('binnen vierzehn Tagen ohne Angabe von Gründen') && vm.includes('10. Haftung') && vm.includes('erst nach Ablauf der 14 Tage'), 'Kunde bekommt Vertragsbestätigung mit AGB und Widerrufsbelehrung');
ok(meldungen.at(-1).Beginn.startsWith('ACHTUNG') && meldungen.at(-1).Bestätigung.startsWith('Ging automatisch'), 'Oskar wird gewarnt: erst nach 14 Tagen anfangen');
// Widerruf
let wd = await post('/api/widerruf', { name: 'Max', mail: 'max@example.com', vertrag: 'Mix & Master vom 30.12.2026' }); const wm = lesen(mails[1] || '');
ok(wd.s === 200 && wd.j.verschickt && wm.includes('Mix & Master vom 30.12.2026') && /Eingegangen am: .+ Uhr/.test(wm) && meldungen.at(-1).Vertrag.startsWith('Mix & Master'), 'Widerruf: Eingangsbestätigung mit Inhalt, Datum und Uhrzeit, Meldung an Oskar');
ok([...speicher.keys()].some(k => k.startsWith('widerruf/')), 'Widerruf ist gespeichert'); ok((await post('/api/widerruf', { name: 'Max', mail: 'max@example.com', vertrag: '' })).s === 400, 'Widerruf ohne Vertrag abgelehnt');
delete process.env.MAIL_USER; wd = await post('/api/widerruf', { name: 'Max', mail: 'max@example.com', vertrag: 'x' }); ok(wd.s === 502 && [...speicher.keys()].filter(k => k.startsWith('widerruf/')).length === 2, 'Widerruf ohne E-Mail-Zugang: gespeichert, Kunde soll zusätzlich schreiben');
// Beat: mp3 und Lizenz sofort nach der Zahlung
mailAn(); const { beatListe } = await import('../netlify/lib/beats.mjs'); const beats = await beatListe(B), b1 = beats[0], b2 = beats[1];
ok(beats.length >= 12 && beats.every(b => b.titel), `Beats von der Startseite gelesen: ${beats.length}`); speicher.set(`beats/${b1.id}.mp3`, Buffer.from('MP3-INHALT'));
const beatKauf = async o => { const x = (await post('/api/auftrag-start', { ...basis, produkt: 'beat', dateien: [], ...o })).j; await post('/api/bezahlen', { id: x.id, u: x.u }); const p = stripeRufe.at(-1).p, z = new URL(p.success_url); return { ...x, p, api: `${B}/api/beat${z.search.replace('nr=', 'id=')}` }; };
const stand = async u => (await fetch(u)).json(), mail = async p => { const n = mails.length; await webhook(p); return mails[n] || ''; };
await nein({ produkt: 'beat', dateien: [], beat: 'gibtesnicht', titel: 'Alle Beats exklusiv' }, 'erfundener Beat');
const k1 = await beatKauf({ beat: b1.id, titel: 'Alle Beats exklusiv', name: 'Łukasz Żółć 🎧' }); ok(k1.p['line_items[0][price_data][product_data][name]'] === `Beat: ${b1.titel}` && k1.p['line_items[0][price_data][unit_amount]'] === '2000', 'Beat: Titel und Preis kommen vom Server');
ok((await stand(k1.api)).stand === 'wartet' && (await fetch(k1.api + '&datei=mp3', { redirect: 'manual' })).status !== 302, 'Beat: vor der Zahlung kein Download');
await webhook(k1.p, 'checkout.session.completed', 'unpaid'); ok((await stand(k1.api)).stand === 'wartet', 'Beat: Überweisung noch nicht da, kein Download');
const roh = await mail(k1.p), bm = lesen(roh.includes('multipart') ? roh.split(/\r\n--[^\r]+\r\n/)[1] : roh); ok((await stand(k1.api)).stand === 'frei', 'Beat: nach der Zahlung sofort frei');
const dl = await fetch(k1.api + '&datei=mp3'); ok(await dl.text() === 'MP3-INHALT' && decodeURIComponent(dl.headers.get('content-disposition')).includes('oskarshoota).mp3'), 'Beat: mp3 kommt an');
const pdf = await fetch(k1.api + '&datei=lizenz'), pb = Buffer.from(await pdf.arrayBuffer()); ok(pdf.status === 200 && pb.subarray(0, 5).toString() === '%PDF-', 'Beat: Lizenz als PDF, auch mit Sonderzeichen im Namen'); if (process.env.PDF_NACH) (await import('node:fs')).writeFileSync(process.env.PDF_NACH, pb);
ok(/application\/pdf/.test(roh) && bm.includes('jetzt hier herunterladen') && bm.includes('100.000 Streams') && bm.includes('Łukasz Żółć') && bm.includes('danke.html?nr='), 'Beat: E-Mail mit Link, Lizenztext und PDF');
ok(meldungen.at(-1).Beginn.includes('automatisch raus'), 'Beat: Oskar erfährt, dass er nichts tun muss');
ok((await fetch(k1.api.slice(0, -1) + (k1.api.endsWith('0') ? '1' : '0'))).status === 404 && (await fetch(`${B}/api/beat?id=${k1.id}&u=${k1.u}&datei=mp3`)).status === 404 && (await fetch(`${B}/api/beat?id=${a.id}&u=${a.u}`)).status === 404, 'Beat: Download nur mit dem richtigen Link');
const k2 = await beatKauf({ beat: b1.id, sofort: false }); await webhook(k2.p); const st2 = await stand(k2.api); ok(st2.stand === 'spaeter' && (new Date(st2.ab) - Date.now()) / 864e5 > 14 && (await fetch(k2.api + '&datei=mp3', { redirect: 'manual' })).status === 409, 'Beat: ohne Zustimmung erst nach der Widerrufsfrist frei');
const alt = JSON.parse(speicher.get(`bezahlt/${k2.id}/auftrag.json`)); speicher.set(`bezahlt/${k2.id}/auftrag.json`, Buffer.from(JSON.stringify({ ...alt, bezahlt: new Date(Date.now() - 15.1 * 864e5).toISOString() }))); ok((await stand(k2.api)).stand === 'frei', 'Beat: nach der Frist automatisch frei');
const k3 = await beatKauf({ titel: b2.titel }); await webhook(k3.p); ok((await stand(k3.api)).stand === 'fehlt' && meldungen.at(-1).Beginn.startsWith('ACHTUNG'), 'Beat: mp3 fehlt, Oskar wird gewarnt');
// Beats verwalten
const as = await (await fetch(meldungen.at(-1).Auftrag)).text(), vl = as.match(/\/api\/beats\?u=[0-9a-f]+/)?.[0]; ok(vl, 'Auftrag ohne mp3 führt zur Hochlade-Seite'); ok((await fetch(`${B}/api/beats?u=${k3.u}`)).status === 404 && !(await (await fetch(B + '/api/beats')).text()).includes('X-Amz'), 'Hochlade-Seite nur mit Oskars Link');
const vs = await (await fetch(B + vl)).text(), up = vs.match(new RegExp(`data-id="${b2.id}" data-url="([^"]+)"`))[1].replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c)); ok((await fetch(up, { method: 'PUT', body: 'NEU', headers: { 'content-type': 'audio/mpeg' } })).status === 200 && (await stand(k3.api)).stand === 'frei', 'mp3 hochgeladen: Kunde kann sofort herunterladen');
const n0 = mails.length; await post('/api/beats', {}); await post('/api/beats', {}); ok(mails.length === n0 + 1 && /To: oskar@example\.com/.test(mails.at(-1)), 'Verwaltungslink geht nur an Oskar, höchstens alle 10 Minuten');
delete process.env.MAIL_USER;
// Angriffe
mailAn(); const roh2 = (p, body, header = {}, method = 'POST') => fetch(B + p, { method, body, headers: header }); let x = await roh2('/api/auftrag-start', 'null'); let xt = await x.text();
ok(x.status === 400 && !/trace|TypeError|file:/.test(xt), 'Angriff: kaputte Anfrage verrät nichts'); ok((await roh2('/api/auftrag-start', '[1]')).status === 400 && (await roh2('/api/auftrag-start', JSON.stringify({ a: 'x'.repeat(300000) }))).status === 400, 'Angriff: falsche oder riesige Anfrage abgelehnt');
const r2 = process.env.R2_URL; process.env.R2_URL = 'kaputt'; x = await roh2('/api/auftrag-start', JSON.stringify({ ...basis, dateien: dat(1) })); xt = await x.text(); process.env.R2_URL = r2; ok(x.status === 500 && xt.includes('hat nicht geklappt') && !/trace|Invalid URL|kaputt/.test(xt), 'Angriff: Absturz zeigt keine Einzelheiten');
ok((await roh2('/api/widerruf', '{}', { origin: 'https://boese.example' })).status === 403 && (await roh2('/api/bezahlen', '{}', { 'sec-fetch-site': 'cross-site' })).status === 403 && (await roh2('/api/bezahlen', undefined, {}, 'DELETE')).status === 405, 'Angriff: fremde Seiten dürfen nichts auslösen');
const g = (await post('/api/auftrag-start', { ...basis, dateien: dat(1) })).j.uploads[0]; ok((await fetch(g, { method: 'PUT', body: Buffer.alloc(5000), headers: { 'content-type': 'application/octet-stream' } })).status === 403, 'Angriff: größere Datei als angemeldet abgelehnt');
await nein({ mail: 'a@example.com,b@example.com' }, 'zwei Empfänger'); await nein({ mail: 'x,y@example.com' }, 'versteckter Empfänger');
const n1 = meldungen.length, falsch = await beatKauf({ beat: b1.id }); await webhook({ ...falsch.p, 'line_items[0][price_data][unit_amount]': '1' }); ok((await stand(falsch.api)).stand === 'wartet' && meldungen.length === n1, 'Angriff: zu wenig bezahlt, kein Download');
ok((await roh2('/', new URLSearchParams({ 'form-name': 'auftrag', Angebot: 'falsch' }), { 'content-type': 'application/x-www-form-urlencoded' })).ok === true && meldungen.length === n1 && !(await readFile(new URL('../public/danke.html', import.meta.url), 'utf8')).includes('<form'), 'Angriff: gefälschte Zahlungsmeldung kommt nicht an');
const mz = mails.length; await post('/api/widerruf', { name: 'PayPal http://boese.example/login', mail: 'opfer@example.com', vertrag: 'Klick www.boese.example', zusatz: 'https://boese.example/x' }); const sm = lesen(mails[mz]); ok(!/https?:\/\/boese|www\.boese|boese\.example/.test(sm) && sm.includes('boese. example') && sm.includes('Tontechnikdabrowski@gmail.com'), 'Angriff: keine anklickbaren Links in E-Mails an Fremde');
for (let i = 0; i < 4; i++) wd = await post('/api/widerruf', { name: 'Max', mail: 'opfer@example.com', vertrag: 'x' }); ok(mails.length === mz + 3 && wd.s === 200 && !wd.j.verschickt && meldungen.at(-1).Hinweis.startsWith('ACHTUNG'), 'Angriff: höchstens drei E-Mails am Tag an dieselbe Adresse, Widerruf zählt trotzdem');
let zu = 0; for (let i = 0; i < 7; i++) { const y = await post('/api/auftrag-start', { ...basis, dateien: Array.from({ length: 6 }, (_, k) => ({ name: k + '.wav', groesse: 480 * 1048576 })) }); if (y.s === 429) zu++; } ok(zu >= 2 && (await post('/api/auftrag-start', { ...basis, dateien: [], dateilink: 'https://we.tl/x' })).s === 200, 'Angriff: Speicher vollmachen wird gestoppt, Bestellen per Link geht weiter');
const kp = (await fetch(B + '/')).headers; ok(/script-src 'self' 'sha256-/.test(kp.get('content-security-policy')) && !/script-src[^;]*unsafe/.test(kp.get('content-security-policy')) && kp.get('x-frame-options') === 'DENY', 'Browser führt nur eigene Skripte aus');
const ps = await fetch(m.Auftrag), pc = ps.headers.get('content-security-policy'); ok(pc.includes("default-src 'none'") && pc.includes("'sha256-") && ps.headers.get('referrer-policy') === 'no-referrer' && ps.headers.get('x-content-type-options') === 'nosniff', 'private Seiten sind abgeschottet');
delete process.env.MAIL_USER;
// Rechtstexte und Links
const { SEITEN } = await import('../werkzeug/recht.mjs'); for (const [f, h] of Object.entries(SEITEN)) ok((await readFile(new URL('../public/' + f, import.meta.url), 'utf8')).replace(/\r\n/g, '\n') === h, `${f} ist aktuell`);
for (const f of ['index', 'bestellen', 'danke', 'datenschutz', 'agb', 'widerruf', 'widerrufen']) { const h = await readFile(new URL(`../public/${f}.html`, import.meta.url), 'utf8'); ok(['agb.html', 'widerruf.html', 'datenschutz.html', 'widerrufen.html'].every(l => h.includes(`href="${l}"`)), `Fußzeile vollständig: ${f}`); }
const k = process.env.STRIPE_SECRET_KEY; delete process.env.STRIPE_SECRET_KEY; await nein({}, 'Konten noch nicht verbunden', 503); process.env.STRIPE_SECRET_KEY = k;

// Startseite und Bestellseite zeigen dieselben Preise
const idx = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
for (const [id, p] of Object.entries(PRODUKTE)) if (id !== 'test') ok(id === 'beat' ? idx.includes(`<div class="price">${p.preis} €`) : new RegExp(`id:'${id}',n:'[^']+',p:${p.preis},`).test(idx), `Preis auf der Startseite stimmt: ${p.name} ${p.preis} €`);
console.error = log; console.log(schlecht ? `FEHLER: ${schlecht}` : 'ALLES OK'); server.close(); server.closeAllConnections(); smtp.close(); process.exitCode = schlecht ? 1 : 0;
