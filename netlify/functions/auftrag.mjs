// Private Auftragsseite für Oskar: Angaben lesen, Stems herunterladen
import { PRODUKTE } from '../../public/produkte.mjs';
import { bestaetigung } from '../lib/recht.mjs';
import { laden, link, stimmt, unterschrift } from '../lib/speicher.mjs';
import { hatMp3, freiAb, downloadSeite } from '../lib/beats.mjs';
import { esc, mb, datum, html } from '../lib/seite.mjs';
import { schutz } from '../lib/schutz.mjs';
const ALLE = "document.getElementById('alle').onclick=async()=>{for(const a of document.querySelectorAll('.d')){a.click();await new Promise(r=>setTimeout(r,1200))}}";
const KOPIE = "document.getElementById('kopie').onclick=async e=>{await navigator.clipboard.writeText(document.getElementById('best').textContent);e.target.textContent='Kopiert'}";

export default schutz(async req => {
  const q = new URL(req.url).searchParams, id = q.get('id');
  if (!stimmt(id, 'oskar', q.get('u'))) return html('Nicht gefunden', '<h1>Nicht gefunden</h1>', 404);
  const a = await laden(`bezahlt/${id}/auftrag.json`);
  if (!a) return html('Nicht gefunden', '<h1>Auftrag nicht mehr vorhanden</h1><p>Dateien werden nach 90 Tagen gelöscht.</p>', 404);
  const seite = new URL(req.url).origin, beat = a.produkt === 'beat', da = beat && await hatMp3(a), dl = beat ? downloadSeite(seite, id) : '';
  const zeile = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '', a1 = u => u && `<a href="${esc(u)}" rel="noopener noreferrer">${esc(u)}</a>`;
  const block = (t, v) => v ? `<h2>${t}</h2><pre>${esc(v)}</pre>` : '';
  const l = d => esc(link('GET', `bezahlt/${id}/${d.key}`, { sekunden: 6 * 3600, query: { 'response-content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(d.name)}` } }));
  return html(`${PRODUKTE[a.produkt].name} – ${a.name}`, `<h1>${esc(PRODUKTE[a.produkt].name)}</h1><dl>${zeile('Kunde', esc(a.name))}${zeile('E-Mail', `<a href="mailto:${esc(a.mail)}">${esc(a.mail)}</a>`)}${zeile('Telefon', esc(a.telefon))}${zeile('Titel', esc(a.titel))}
${zeile('Wunschtermin', a.termin && datum(a.termin + 'T12:00Z', { dateStyle: 'full', timeZone: 'UTC' }))}${zeile('Bezahlt', `${esc(a.betrag)} € am ${datum(a.bezahlt)}`)}${zeile('Auftragsnummer', a.id)}${beat ? zeile('Lieferung', !da ? `<b>Die mp3 fehlt noch.</b> <a href="/api/beats?u=${unterschrift('beats-verwaltung', 'oskar')}">Jetzt hochladen</a>, dann kann der Kunde sie über seinen Link laden.` : freiAb(a) > new Date() ? `automatisch, Download wird am ${datum(freiAb(a))} frei` : 'automatisch, der Kunde kann schon herunterladen') + zeile('Link des Kunden', a1(dl)) : zeile('Beginn', a.sofort ? 'Du darfst sofort anfangen' : '<b>Erst nach Ablauf der 14-tägigen Widerrufsfrist anfangen</b>')}${zeile('Bestätigung', a.bestaetigt ? 'automatisch an den Kunden verschickt' : '<b>noch nicht verschickt, siehe unten</b>')}${zeile('Referenz', a1(a.referenz))}${zeile('Dateien als Link', a1(a.dateilink))}</dl>
${block('Bemerkungen', a.bemerkungen)}${block('So hätte er oder sie es gern', a.wunsch)}
${a.dateien.length ? `<h2>${a.dateien.length} Audiodateien</h2><button id="alle">Alle herunterladen</button><ul>${a.dateien.map(d => `<li><a class="d" href="${l(d)}">${esc(d.name)}</a><span>${mb(d.groesse)}</span></li>`).join('')}</ul>` : ''}
${a.bestaetigt ? '' : `<h2>Bestätigung für den Kunden</h2><p>Bitte per E-Mail an ${esc(a.mail)} schicken, bevor du anfängst.</p><button id="kopie">Text kopieren</button><pre id="best" style="margin-top:12px;max-height:240px;overflow:auto">${esc(bestaetigung(a, PRODUKTE[a.produkt], beat && { link: dl, ab: freiAb(a), da }).text)}</pre>`}`, 200, [a.dateien.length && ALLE, !a.bestaetigt && KOPIE]);
});
export const config = { path: '/api/auftrag', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
