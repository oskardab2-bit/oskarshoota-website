// Lizenz als PDF
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { lizenz } from './recht.mjs';
export async function lizenzPdf(a) {
  const doc = await PDFDocument.create(), normal = await doc.embedFont(StandardFonts.Helvetica), fett = await doc.embedFont(StandardFonts.HelveticaBold);
  // Die eingebaute Schrift kennt nur westeuropäische Zeichen. Der genaue Wortlaut steht zusätzlich in der E-Mail.
  const kann = new Set(normal.getCharacterSet()), ersatz = { ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ı: 'i' };
  const rein = s => [...String(s).normalize('NFC')].map(c => kann.has(c.codePointAt(0)) ? c : ersatz[c] || [...c.normalize('NFKD')].filter(x => kann.has(x.codePointAt(0))).join('') || (/\p{L}/u.test(c) ? '?' : '')).join('');
  const L = lizenz(a), rand = 56, breite = 595 - 2 * rand; let seite, y;
  const neu = () => { seite = doc.addPage([595, 842]); y = 842 - rand; };
  const text = (s, { font = normal, size = 11, abstand = 8 } = {}) => {
    const zeilen = []; let z = '';
    for (let w of rein(s).split(/\s+/)) {
      if (z && font.widthOfTextAtSize(`${z} ${w}`, size) > breite) { zeilen.push(z); z = ''; }
      while (font.widthOfTextAtSize(w, size) > breite) { let n = w.length - 1; while (font.widthOfTextAtSize(w.slice(0, n), size) > breite) n--; zeilen.push(w.slice(0, n)); w = w.slice(n); }
      z = z ? `${z} ${w}` : w;
    }
    for (const t of [...zeilen, z]) { if (y < rand + size * 1.4) neu(); y -= size * 1.4; seite.drawText(t, { x: rand, y, size, font, color: rgb(.07, .08, .07) }); }
    y -= abstand;
  };
  neu(); seite.drawRectangle({ x: 0, y: 832, width: 595, height: 10, color: rgb(.22, 1, .08) });
  text(L.titel, { font: fett, size: 24, abstand: 14 });
  for (const [k, v] of L.angaben) text(`${k}: ${v}`, { abstand: 3 });
  y -= 14; text('Was du mit dem Beat machen darfst', { font: fett, size: 14 });
  L.punkte.forEach((p, i) => text(`${i + 1}. ${p}`));
  y -= 10; text(L.schluss, { size: 9 });
  doc.setTitle(rein(`${L.titel} ${a.titel}`)); doc.setAuthor('oskarshoota');
  return Buffer.from(await doc.save());
}
export const pdfName = a => `Lizenz ${a.titel.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').slice(0, 80)}.pdf`;
