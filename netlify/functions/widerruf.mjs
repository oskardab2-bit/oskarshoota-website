// Widerrufsfunktion nach § 356a BGB: speichern, Oskar benachrichtigen, Eingang bestätigen
import { randomUUID } from 'node:crypto';
import { bereit, speichern, json, fehler } from '../lib/speicher.mjs';
import { schutz, lies, text, zeile, istMail, ohneLinks, erlaubt } from '../lib/schutz.mjs';
import { sende, melde } from '../lib/post.mjs';
const PRO_TAG = 60; // schützt das Gmail-Konto: mehr als 500 E-Mails am Tag würde Google sperren

export default schutz(async req => {
  if (req.method !== 'POST') return fehler('Nur POST', 405);
  const b = await lies(req); if (!b) return fehler('Ungültige Anfrage');
  const w = { name: zeile(b.name, 120), mail: text(b.mail, 200), vertrag: zeile(b.vertrag, 500), zusatz: text(b.zusatz, 2000) };
  if (!w.name) return fehler('Bitte gib deinen Namen an.');
  if (!istMail(w.mail)) return fehler('Bitte gib eine gültige E-Mail-Adresse an.');
  if (!w.vertrag) return fehler('Bitte gib an, welchen Vertrag du widerrufst.');
  const jetzt = new Date(), zeit = jetzt.toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'medium', timeZone: 'Europe/Berlin' }), id = `${jetzt.toISOString().slice(0, 10)}-${randomUUID().slice(0, 8)}`;
  const brief = (sicher = x => x) => `EINGANGSBESTÄTIGUNG FÜR DEINEN WIDERRUF

Eingegangen am: ${zeit} Uhr
Vorgang: ${id}

Inhalt der Widerrufserklärung:
Hiermit widerrufe ich den folgenden Vertrag: ${sicher(w.vertrag)}
Name: ${sicher(w.name)}
E-Mail für diese Bestätigung: ${w.mail}${w.zusatz ? `\nWeitere Angaben: ${sicher(w.zusatz)}` : ''}

Tontechnik Dabrowski, Inhaber Oskar Dabrowski, Idastraße 8, 44388 Dortmund
Telefon: +49 176 32614165, E-Mail: Tontechnikdabrowski@gmail.com

Diese Nachricht bestätigt nur den Eingang deines Widerrufs.`;
  // Der Widerruf wird immer angenommen und gespeichert. Begrenzt sind nur die E-Mails, damit niemand das Formular als Spam-Schleuder benutzt.
  const post = bereit() && await erlaubt('widerruf', PRO_TAG).catch(() => false);
  const verschickt = post && await erlaubt(`widerruf|${w.mail.toLowerCase()}`, 3).catch(() => false) && await sende({ an: w.mail, betreff: 'Eingangsbestätigung für deinen Widerruf', text: brief(ohneLinks) });
  const ok = await Promise.allSettled([
    bereit() ? speichern(`widerruf/${id}.json`, { id, ...w, eingang: jetzt.toISOString(), verschickt }).then(() => true) : false,
    post && melde(`WIDERRUF von ${ohneLinks(w.name)}`, { Name: ohneLinks(w.name), 'E-Mail': w.mail, Vertrag: ohneLinks(w.vertrag), Angaben: ohneLinks(w.zusatz) || '-', Vorgang: id, Eingang: `${zeit} Uhr`,
      Hinweis: verschickt ? 'Der Kunde hat die Eingangsbestätigung automatisch per E-Mail bekommen.' : 'ACHTUNG: Bitte schicke dem Kunden sofort eine Eingangsbestätigung per E-Mail, automatisch ging sie nicht raus.' })]);
  if (ok[1].value !== true) { // Oskar weiß nichts davon: Kunde soll zusätzlich schreiben
    console.error('Widerruf nicht gespeichert', ok);
    return fehler('Dein Widerruf konnte nicht vollständig übermittelt werden. Schick ihn bitte per E-Mail an Tontechnikdabrowski@gmail.com.', 502);
  }
  return json({ id, zeit, bestaetigung: brief(), verschickt });
});
export const config = { path: '/api/widerruf', rateLimit: { windowLimit: 3, windowSize: 180, aggregateBy: ['ip', 'domain'] } };
