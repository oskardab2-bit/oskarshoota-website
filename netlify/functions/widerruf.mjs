// Widerrufsfunktion nach § 356a BGB: speichern, Oskar benachrichtigen, Eingang bestätigen
import { randomUUID } from 'node:crypto';
import { bereit, speichern, json, fehler } from '../lib/speicher.mjs';
import { sende, melde } from '../lib/post.mjs';
const text = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max);

export default async req => {
  if (req.method !== 'POST') return fehler('Nur POST', 405);
  let b; try { b = await req.json(); } catch { return fehler('Ungültige Anfrage'); }
  const w = { name: text(b.name, 120), mail: text(b.mail, 200), vertrag: text(b.vertrag, 500), zusatz: text(b.zusatz, 2000) };
  if (!w.name) return fehler('Bitte gib deinen Namen an.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(w.mail)) return fehler('Bitte gib eine gültige E-Mail-Adresse an.');
  if (!w.vertrag) return fehler('Bitte gib an, welchen Vertrag du widerrufst.');
  const jetzt = new Date(), zeit = jetzt.toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'medium', timeZone: 'Europe/Berlin' }), id = `${jetzt.toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}`;
  const bestaetigung = `EINGANGSBESTÄTIGUNG FÜR DEINEN WIDERRUF

Eingegangen am: ${zeit} Uhr
Vorgang: ${id}

Inhalt der Widerrufserklärung:
Hiermit widerrufe ich den folgenden Vertrag: ${w.vertrag}
Name: ${w.name}
E-Mail für diese Bestätigung: ${w.mail}${w.zusatz ? `\nWeitere Angaben: ${w.zusatz}` : ''}

Tontechnik Dabrowski, Inhaber Oskar Dabrowski, Idastraße 8, 44388 Dortmund
Telefon: +49 176 32614165, E-Mail: Tontechnikdabrowski@gmail.com

Diese Nachricht bestätigt nur den Eingang deines Widerrufs.`;
  const seite = (process.env.URL || new URL(req.url).origin).replace(/\/$/, '');
  const verschickt = await sende({ an: w.mail, betreff: 'Eingangsbestätigung für deinen Widerruf', text: bestaetigung });
  const ok = await Promise.allSettled([
    bereit() ? speichern(`widerruf/${id}.json`, { id, ...w, eingang: jetzt.toISOString(), verschickt }).then(() => true) : false,
    melde(seite, 'widerruf', { subject: `WIDERRUF von ${w.name}`, Name: w.name, 'E-Mail': w.mail, Vertrag: w.vertrag, Angaben: w.zusatz || '-', Eingang: `${zeit} Uhr`,
      Hinweis: verschickt ? 'Der Kunde hat die Eingangsbestätigung automatisch per E-Mail bekommen.' : 'ACHTUNG: Bitte schicke dem Kunden sofort eine Eingangsbestätigung per E-Mail, automatisch ging sie nicht raus.' })]);
  if (!ok.some(r => r.value === true)) { console.error('Widerruf nicht gespeichert', ok); return fehler('Dein Widerruf konnte nicht übermittelt werden. Schick ihn bitte per E-Mail an Tontechnikdabrowski@gmail.com.', 502); }
  return json({ id, zeit, bestaetigung, verschickt });
};
export const config = { path: '/api/widerruf', rateLimit: { windowLimit: 3, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
