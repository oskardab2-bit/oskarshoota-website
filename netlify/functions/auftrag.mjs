// Private Auftragsseite für Oskar: Angaben lesen, Stems herunterladen
import { PRODUKTE } from '../../public/produkte.mjs';
import { bestaetigung } from '../lib/recht.mjs';
import { laden, link, stimmt } from '../lib/speicher.mjs';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mb = n => (n / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB';
const datum = (d, o = { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' }) => new Date(d).toLocaleString('de-DE', o);
const html = (t, body, status = 200) => new Response(`<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(t)}</title>
<link rel="stylesheet" href="/fonts/fonts.css"><style>body{font:16px/1.55 Inter,system-ui,sans-serif;max-width:760px;margin:0 auto;padding:32px 18px;color:#111312}h1,h2{font-family:Archivo,sans-serif;line-height:1.1}h2{font-size:20px;margin:32px 0 8px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;background:#f5f6f4;border-radius:14px;padding:16px;margin:0}dl{display:grid;grid-template-columns:auto 1fr;gap:6px 18px}dt{color:#686d69}dd{margin:0;overflow-wrap:anywhere}
li{padding:8px 0;border-bottom:1px solid #e8eae7;display:flex;justify-content:space-between;gap:12px;overflow-wrap:anywhere}ul{list-style:none;padding:0}button{font:600 15px Inter,sans-serif;min-height:44px;padding:0 20px;border-radius:999px;border:0;background:#39ff14;cursor:pointer}</style>${body}</html>`,
  { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' } });

export default async req => {
  const q = new URL(req.url).searchParams, id = q.get('id');
  if (!stimmt(id, 'oskar', q.get('u'))) return html('Nicht gefunden', '<h1>Nicht gefunden</h1>', 404);
  const a = await laden(`bezahlt/${id}/auftrag.json`);
  if (!a) return html('Nicht gefunden', '<h1>Auftrag nicht mehr vorhanden</h1><p>Dateien werden nach 90 Tagen gelöscht.</p>', 404);
  const zeile = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '', a1 = u => u && `<a href="${esc(u)}" rel="noopener noreferrer">${esc(u)}</a>`;
  const block = (t, v) => v ? `<h2>${t}</h2><pre>${esc(v)}</pre>` : '';
  const l = d => esc(link('GET', `bezahlt/${id}/${d.key}`, { sekunden: 6 * 3600, query: { 'response-content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(d.name)}` } }));
  return html(`${PRODUKTE[a.produkt].name} – ${a.name}`, `<h1>${esc(PRODUKTE[a.produkt].name)}</h1><dl>${zeile('Kunde', esc(a.name))}${zeile('E-Mail', `<a href="mailto:${esc(a.mail)}">${esc(a.mail)}</a>`)}${zeile('Telefon', esc(a.telefon))}${zeile('Titel', esc(a.titel))}
${zeile('Wunschtermin', a.termin && datum(a.termin + 'T12:00Z', { dateStyle: 'full', timeZone: 'UTC' }))}${zeile('Bezahlt', `${esc(a.betrag)} € am ${datum(a.bezahlt)}`)}${zeile('Auftragsnummer', a.id)}${zeile('Beginn', a.sofort ? 'Du darfst sofort anfangen' : '<b>Erst nach Ablauf der 14-tägigen Widerrufsfrist anfangen</b>')}${zeile('Bestätigung', a.bestaetigt ? 'automatisch an den Kunden verschickt' : '<b>noch nicht verschickt, siehe unten</b>')}${zeile('Referenz', a1(a.referenz))}${zeile('Dateien als Link', a1(a.dateilink))}</dl>
${block('Bemerkungen', a.bemerkungen)}${block('So hätte er oder sie es gern', a.wunsch)}
${a.dateien.length ? `<h2>${a.dateien.length} Audiodateien</h2><button id="alle">Alle herunterladen</button><ul>${a.dateien.map(d => `<li><a class="d" href="${l(d)}">${esc(d.name)}</a><span>${mb(d.groesse)}</span></li>`).join('')}</ul>
<script>document.getElementById('alle').onclick=async()=>{for(const a of document.querySelectorAll('.d')){a.click();await new Promise(r=>setTimeout(r,1200))}}</script>` : ''}
${a.bestaetigt ? '' : `<h2>Bestätigung für den Kunden</h2><p>Bitte per E-Mail an ${esc(a.mail)} schicken, bevor du anfängst.</p><button id="kopie">Text kopieren</button><pre id="best" style="margin-top:12px;max-height:240px;overflow:auto">${esc(bestaetigung(a, PRODUKTE[a.produkt]).text)}</pre><script>document.getElementById('kopie').onclick=async e=>{await navigator.clipboard.writeText(document.getElementById('best').textContent);e.target.textContent='Kopiert'}</script>`}`);
};
export const config = { path: '/api/auftrag' };
