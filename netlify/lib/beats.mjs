// Beats: Liste von der Startseite, mp3s liegen privat im Speicher unter beats/<YouTube-ID>.mp3
import { FRIST_TAGE } from '../../public/produkte.mjs';
import { groesse, unterschrift } from './speicher.mjs';
export const mp3 = id => `beats/${id}.mp3`;
export async function beatListe(seite) {
  const r = await fetch(`${seite}/index.html`); if (!r.ok) throw new Error('Startseite ' + r.status);
  const teil = (await r.text()).split('const beats=[')[1]?.split('\n];')[0] || '';
  const liste = [...teil.matchAll(/\{id:'([\w-]{11})',t:'((?:[^'\\]|\\.)*)'/g)].map(m => ({ id: m[1], titel: m[2].replace(/\\(.)/g, '$1') }));
  if (!liste.length) throw new Error('Keine Beats auf der Startseite gefunden');
  return liste;
}
export const hatMp3 = async a => Boolean(a.beat) && await groesse(mp3(a.beat)) > 0;
// Ohne Zustimmung zur sofortigen Lieferung wird der Download erst nach der Widerrufsfrist frei
export const freiAb = a => new Date(new Date(a.bezahlt).getTime() + (a.sofort ? 0 : FRIST_TAGE * 864e5));
export const downloadSeite = (seite, id) => `${seite}/danke.html?nr=${id}&u=${unterschrift(id, 'beat')}`;
