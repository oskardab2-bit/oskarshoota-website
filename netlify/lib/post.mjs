// E-Mails an Kunden über das Gmail-Konto von Oskar (App-Passwort in Netlify: MAIL_USER, MAIL_APP_PASSWORT)
import nodemailer from 'nodemailer';
export const mailBereit = () => Boolean(process.env.MAIL_USER && process.env.MAIL_APP_PASSWORT);
let versand;
export async function sende({ an, betreff, text, anhang }) {
  if (!mailBereit()) return false;
  versand ??= nodemailer.createTransport(process.env.MAIL_SERVER ? JSON.parse(process.env.MAIL_SERVER)
    : { host: 'smtp.gmail.com', port: 465, secure: true, connectionTimeout: 10000, auth: { user: process.env.MAIL_USER.trim(), pass: process.env.MAIL_APP_PASSWORT.replace(/\s/g, '') } });
  try { await versand.sendMail({ from: { name: 'oskarshoota', address: process.env.MAIL_USER.trim() }, to: an, replyTo: 'Tontechnikdabrowski@gmail.com', bcc: process.env.MAIL_USER.trim(), subject: betreff.replace(/[\r\n]+/g, ' '), text, attachments: anhang }); return true; }
  catch (e) { console.error('E-Mail:', e.message); return false; }
}
// Netlify-Formular: schickt Oskar eine Nachricht
export async function melde(seite, name, felder) {
  const r = await fetch(seite + '/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ 'form-name': name, ...felder }) });
  return r.ok;
}
