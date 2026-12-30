// E-Mails an Kunden über das Gmail-Konto von Oskar (App-Passwort in Netlify: MAIL_USER, MAIL_APP_PASSWORT)
import nodemailer from 'nodemailer';
export const mailBereit = () => Boolean(process.env.MAIL_USER && process.env.MAIL_APP_PASSWORT);
let versand;
export async function sende({ an, betreff, text, anhang }) {
  if (!mailBereit()) return false;
  versand ??= nodemailer.createTransport(process.env.MAIL_SERVER ? JSON.parse(process.env.MAIL_SERVER)
    : { host: 'smtp.gmail.com', port: 465, secure: true, connectionTimeout: 10000, auth: { user: process.env.MAIL_USER.trim(), pass: process.env.MAIL_APP_PASSWORT.replace(/\s/g, '') } });
  try { const r = await versand.sendMail({ from: { name: 'oskarshoota', address: process.env.MAIL_USER.trim() }, to: { name: '', address: an.trim() }, ...(an === process.env.MAIL_USER ? {} : { replyTo: 'Tontechnikdabrowski@gmail.com', bcc: process.env.MAIL_USER.trim() }), subject: betreff.replace(/[\r\n]+/g, ' '), text, attachments: anhang }); return !r.rejected?.length; }
  catch (e) { console.error('E-Mail:', e.message); return false; }
}
// Meldung an Oskar. Kommt nur vom Server: Ein öffentliches Formular könnte jeder für gefälschte Meldungen benutzen.
export const melde = (betreff, felder) => sende({ an: process.env.MAIL_USER, betreff, text: Object.entries(felder).map(([k, v]) => `${k}: ${v}`).join('\n\n') });
