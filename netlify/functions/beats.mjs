// Private Seite für Oskar: Welche Beats haben schon eine mp3? Fehlende hochladen.
// Ohne Schlüssel kann man sich nur den Link an Oskars eigenes Postfach schicken lassen.
import { laden, speichern, link, stimmt, unterschrift, groesse, bereit, json, fehler } from '../lib/speicher.mjs';
import { beatListe, mp3 } from '../lib/beats.mjs';
import { html, esc, mb } from '../lib/seite.mjs';
import { schutz, erlaubt } from '../lib/schutz.mjs';
import { sende } from '../lib/post.mjs';
const ID = 'beats-verwaltung';
const LINK = `document.getElementById('los').onclick=async e=>{e.target.disabled=true;const r=await fetch('/api/beats',{method:'POST'});const j=await r.json().catch(()=>({}));document.getElementById('t').textContent=j.text||j.fehler||'Das hat nicht geklappt.'}`;
const HOCH = `const hoch=async(i,f)=>{const s=document.getElementById('s-'+i.dataset.id);if(!/\\.mp3$/i.test(f.name)||!f.size||f.size>1e8){s.textContent='Bitte eine mp3-Datei unter 100 MB wählen.';return}
s.textContent='Lädt hoch …';try{const r=await fetch(i.dataset.url,{method:'PUT',body:f,headers:{'content-type':'audio/mpeg'}});if(!r.ok)throw 0;s.textContent='✓ Hochgeladen'}catch{s.textContent='Hat nicht geklappt. Lade die Seite neu und versuch es noch einmal.'}};
for(const i of document.querySelectorAll('[data-id]'))i.onchange=()=>i.files[0]&&hoch(i,i.files[0]);
document.getElementById('viele').onchange=async e=>{for(const f of e.target.files){const i=document.querySelector('[data-id="'+CSS.escape(f.name.replace(/\\.mp3$/i,''))+'"]');if(i)await hoch(i,f)}}`;
export default schutz(async req => {
  if (!bereit()) return fehler('Gerade nicht möglich.', 503);
  const u = new URL(req.url), seite = u.origin;
  if (req.method === 'POST') {
    const zuletzt = await laden('verwaltung.json');
    if (zuletzt && Date.now() - zuletzt.gesendet < 10 * 60e3) return json({ text: 'Der Link wurde gerade erst verschickt. Schau in dein Postfach.' });
    if (!await erlaubt('verwaltung', 5)) return fehler('Für heute wurde der Link oft genug verschickt.', 429);
    await speichern('verwaltung.json', { gesendet: Date.now() });
    const ok = await sende({ an: process.env.MAIL_USER, betreff: 'Dein Link: Beats verwalten', text: `Hier siehst du, welche Beats schon eine mp3 haben, und lädst neue hoch:\n\n${seite}/api/beats?u=${unterschrift(ID, 'oskar')}\n\nGib den Link nicht weiter. Speichere ihn am besten als Lesezeichen.` });
    return ok ? json({ text: 'Der Link ist in deinem Postfach.' }) : fehler('Die E-Mail konnte nicht verschickt werden.', 502);
  }
  if (!u.searchParams.has('u')) return html('Beats verwalten', `<h1>Beats verwalten</h1><p>Diese Seite ist nur für Oskar. Der Link dazu kommt per E-Mail an ihn.</p><button id="los">Link schicken</button><p id="t" role="status"></p>`, 200, [LINK]);
  if (!stimmt(ID, 'oskar', u.searchParams.get('u'))) return html('Nicht gefunden', '<h1>Nicht gefunden</h1>', 404);
  const liste = await Promise.all((await beatListe(seite)).map(async b => ({ ...b, g: await groesse(mp3(b.id)) }))), fehlt = liste.filter(b => b.g <= 0).length;
  return html('Beats verwalten', `<h1>Beats verwalten</h1><p id="stand">${fehlt ? `<b>${fehlt} von ${liste.length} Beats haben noch keine mp3.</b> Käufer bekommen sie sonst nicht sofort.` : `Alle ${liste.length} Beats haben eine mp3 und werden nach dem Kauf automatisch ausgeliefert.`}</p>
<ul>${liste.map(b => `<li><span>${esc(b.titel)}<br><small id="s-${b.id}">${b.g > 0 ? `✓ mp3 da, ${mb(b.g)} · <a href="${esc(link('GET', mp3(b.id), { sekunden: 3600 }))}">Anhören</a>` : 'mp3 fehlt'}</small></span><label class="k">${b.g > 0 ? 'Ersetzen' : 'mp3 hochladen'}<input type="file" accept=".mp3,audio/mpeg" data-id="${b.id}" data-url="${esc(link('PUT', mp3(b.id), { sekunden: 3 * 3600, header: { 'content-type': 'audio/mpeg' } }))}"></label></li>`).join('')}</ul>
<h2>Mehrere auf einmal</h2><p>Dafür muss jede Datei wie die YouTube-Nummer des Beats heißen, zum Beispiel ${liste[0].id}.mp3.</p><input type="file" id="viele" multiple accept=".mp3,audio/mpeg">`, 200, [HOCH]);
});
export const config = { path: '/api/beats', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
