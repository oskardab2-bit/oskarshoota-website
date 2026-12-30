// Baut public/agb.html und public/widerruf.html aus netlify/lib/recht.mjs.  Aufruf: node werkzeug/recht.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { AGB, WIDERRUF, ERLOESCHEN, FORMULAR, STAND } from '../netlify/lib/recht.mjs';
const P = new URL('../public/', import.meta.url), lies = async f => (await readFile(new URL(f, P), 'utf8')).replace(/\r\n/g, '\n');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/https:\/\/oskarshoota\.netlify\.app\/(\w+\.html)/g, '<a href="$1">$&</a>');
const vorlage = await lies('datenschutz.html');
export const seite = (titel, inhalt) => vorlage.replace(/<title>.*?<\/title>/, `<title>${titel} – oskarshoota</title>`).replace(/<main>[\s\S]*<\/main>/, () => `<main>\n <h1>${titel}</h1>\n${inhalt}\n <p style="margin-top:32px;color:var(--mute)">Stand: ${STAND}</p>\n</main>`);
const bl = ([t, a]) => ` <h2>${esc(t)}</h2>\n${a.map(x => ` <p>${esc(x)}</p>`).join('\n')}`;
export const SEITEN = {
  'agb.html': seite('AGB', AGB.map(bl).join('\n')),
  'widerruf.html': seite('Widerrufsbelehrung', `${WIDERRUF.map(bl).join('\n')}\n${bl(ERLOESCHEN)}\n <p style="margin-top:28px"><a class="btn" href="widerrufen.html">Vertrag widerrufen</a></p>\n <h2>Muster-Widerrufsformular</h2>\n${FORMULAR.map(x => ` <p>${esc(x)}</p>`).join('\n')}`),
};
if (process.argv[1]?.endsWith('recht.mjs')) for (const [f, h] of Object.entries(SEITEN)) await writeFile(new URL(f, P), h);
