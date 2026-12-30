// AGB und Widerrufsbelehrung: eine Quelle für die Webseiten (node werkzeug/recht.mjs) und die Bestätigungs-E-Mail.
import { EINWILLIGUNG } from '../../public/produkte.mjs';
export const STAND = '30.12.2026';
const FIRMA = 'Tontechnik Dabrowski, Inhaber Oskar Dabrowski, Idastraße 8, 44388 Dortmund';
const TEL = '+49 176 32614165', MAIL = 'Tontechnikdabrowski@gmail.com', SEITE = 'https://oskarshoota.netlify.app';

// Gilt als Text in den AGB und in der Lizenz, die der Käufer als PDF bekommt
const LIZENZ = [
  'Du bekommst ein einfaches (nicht exklusives), zeitlich und räumlich unbegrenztes Recht, mit dem Beat einen Song aufzunehmen, zu veröffentlichen und damit Geld zu verdienen, zum Beispiel über Streaming, Downloads, Videos und Auftritte.',
  'Die Normal License gilt für insgesamt bis zu 100.000 Streams dieses Songs. Alle Plattformen zählen zusammen, Videoaufrufe eingeschlossen. Für mehr Streams brauchst du eine Full License. Melde dich dafür bitte, bevor du die Grenze erreichst.',
  'Nenne mich bei jeder Veröffentlichung als Produzent: „prod. oskarshoota“.',
  'Nicht erlaubt ist es, den Beat ohne eigenen Song weiterzugeben oder zu verkaufen, ihn anderen zu lizenzieren, ihn als eigenes Werk auszugeben oder den reinen Beat bei Content ID oder ähnlichen Systemen anzumelden.',
  'Ich bleibe Urheber und darf den Beat weiter lizenzieren. Verkaufe ich ihn später exklusiv, bleibt deine Lizenz bestehen. Full License und Exklusivrechte vereinbaren wir einzeln.'];

export const AGB = [
  ['1. Anbieter und Geltung', [
    `Diese Allgemeinen Geschäftsbedingungen gelten für alle Bestellungen über ${SEITE} bei ${FIRMA}, Telefon ${TEL}, E-Mail ${MAIL} (im Folgenden „ich“).`,
    'Sie gelten für Verbraucher und Unternehmer. Verbraucher ist, wer überwiegend zu privaten Zwecken bestellt (§ 13 BGB). Die Plugins ADLIPZ und ROOMZ werden über Gumroad verkauft, dafür gelten die Bedingungen von Gumroad.']],
  ['2. Bestellung und Vertragsschluss', [
    'Du wählst ein Angebot, füllst das Bestellformular aus und klickst auf „Jetzt kaufen“. Danach kommst du zur Bezahlseite. Bis du dort die Zahlung abschließt, kannst du alle Angaben ändern oder den Vorgang abbrechen.',
    'Der Vertrag kommt zustande, wenn du die Bezahlung auf der Bezahlseite abschließt. Bei Zahlung per Überweisung kommt er zustande, wenn du dort die Überweisung als Zahlungsart bestätigst.',
    'Ich speichere deine Bestellung und schicke dir eine Bestätigung mit dem Inhalt des Vertrags, diesen AGB und der Widerrufsbelehrung per E-Mail. Vertragssprache ist Deutsch.',
    'Wenn du noch nicht 18 bist, brauchst du für eine Bestellung die Zustimmung deiner Eltern oder Erziehungsberechtigten.']],
  ['3. Preise und Zahlung', [
    'Es gelten die Preise, die bei der Bestellung angezeigt werden. Alle Preise sind Endpreise in Euro. Die gesetzliche Umsatzsteuer ist enthalten, soweit sie anfällt. Versandkosten gibt es nicht.',
    'Du kannst mit den Zahlungsarten bezahlen, die dir auf der Bezahlseite angezeigt werden. Die Zahlung ist sofort fällig und wird über Stripe abgewickelt. Bei Überweisung beginne ich, sobald das Geld eingegangen ist.']],
  ['4. Deine Dateien und Rechte', [
    'Du stellst mir vollständige und verwendbare Dateien zur Verfügung. Behalte immer eine eigene Sicherungskopie. Hochgeladene Dateien werden 90 Tage nach der Zahlung gelöscht.',
    'Du darfst mir nur Material schicken, das du verwenden darfst, zum Beispiel Beats, Samples und Aufnahmen, an denen du die nötigen Rechte hast. Verletzt du diese Pflicht schuldhaft und nimmt mich deshalb jemand in Anspruch, ersetzt du mir den dadurch entstandenen Schaden einschließlich angemessener Rechtsverteidigungskosten.',
    'Alle Rechte an deiner Musik bleiben bei dir. Ich nutze dein Material nur für deinen Auftrag.']],
  ['5. Mix & Master', [
    'Der Preis gilt für einen Track. Enthalten sind ein vollständiger Mix und ein Stereo-Master.',
    'Du bekommst das Ergebnis innerhalb von 7 Tagen, nachdem die Zahlung und alle nötigen Dateien bei mir eingegangen sind. Hast du nicht verlangt, dass ich vor Ablauf der Widerrufsfrist beginne, starten die 7 Tage erst nach Ablauf der Widerrufsfrist.',
    'Drei Korrekturrunden sind im Preis enthalten. Weitere Änderungen mache ich nach Absprache gegen einen Aufpreis, den ich dir vorher nenne. Deine gesetzlichen Rechte bei Mängeln bleiben davon unberührt.',
    'Ich setze deine Wünsche nach bestem Können um. Innerhalb dieser Vorgaben entscheide ich über die künstlerische Umsetzung.',
    'Nach vollständiger Zahlung darfst du das Ergebnis zeitlich, räumlich und inhaltlich unbegrenzt nutzen und veröffentlichen.']],
  ['6. Studio Sessions und Podcast', [
    'Dein Wunschtermin ist erst verbindlich, wenn ich ihn bestätigt habe. Finden wir keinen passenden Termin, bekommst du dein Geld vollständig zurück.',
    'Bis 24 Stunden vor Beginn kannst du einen bestätigten Termin kostenlos verschieben. Sagst du später ab oder kommst du nicht, kann ich den vereinbarten Preis verlangen. Abgezogen wird, was ich dadurch spare oder durch eine andere Buchung einnehme. Dein gesetzliches Widerrufsrecht bleibt davon unberührt.',
    'Die gebuchte Zeit beginnt zum vereinbarten Zeitpunkt. Verspätest du dich, verlängert sie sich nicht automatisch. Kann ich einen Termin nicht einhalten, bekommst du einen Ersatztermin oder auf Wunsch dein Geld zurück.',
    'Geh bitte sorgfältig mit Räumen und Technik um. Für Schäden, die du schuldhaft verursachst, haftest du nach den gesetzlichen Regeln.']],
  ['7. Beats: Normal License', [
    'Sobald deine Zahlung eingegangen ist, bekommst du sofort einen Link zum Herunterladen des Beats als mp3 und deine Lizenz als PDF, auf der Dankeseite und per E-Mail. Bei Überweisung kann der Zahlungseingang ein bis zwei Werktage dauern.',
    'Hast du der sofortigen Lieferung nicht zugestimmt, wird der Download nach Ablauf der Widerrufsfrist automatisch frei. Der Link funktioniert mindestens 60 Tage. Speichere die mp3 und die Lizenz bitte bei dir.',
    ...LIZENZ]],
  ['8. Widerrufsrecht', [
    `Verbraucher haben ein gesetzliches Widerrufsrecht. Einzelheiten stehen in der Widerrufsbelehrung unter ${SEITE}/widerruf.html.`]],
  ['9. Mängel', [
    'Es gelten die gesetzlichen Rechte bei Mängeln, auch für digitale Inhalte wie Beats. Wenn etwas nicht stimmt, schreib mir einfach, dann kümmere ich mich darum.']],
  ['10. Haftung', [
    'Ich hafte unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper oder Gesundheit, nach dem Produkthaftungsgesetz und soweit ich eine Garantie übernommen habe.',
    'Bei leichter Fahrlässigkeit hafte ich nur, wenn ich eine wesentliche Vertragspflicht verletze. Das ist eine Pflicht, deren Erfüllung den Vertrag erst möglich macht und auf die du dich verlassen darfst. Die Haftung ist dann auf den vertragstypischen, vorhersehbaren Schaden begrenzt. Im Übrigen ist die Haftung bei leichter Fahrlässigkeit ausgeschlossen.']],
  ['11. Schlussbestimmungen', [
    'Es gilt deutsches Recht ohne das UN-Kaufrecht. Bist du Verbraucher, gilt das nur, soweit dir dadurch nicht der Schutz zwingender Vorschriften des Landes entzogen wird, in dem du lebst.',
    'Ich bin nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.',
    'Ist eine Bestimmung unwirksam, bleiben die übrigen wirksam.']],
];

// Gesetzliches Muster, Anlage 1 zu Artikel 246a § 1 Absatz 2 Satz 2 EGBGB. Wortlaut nicht ändern.
export const WIDERRUF = [
  ['Widerrufsrecht', [
    'Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.',
    'Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.',
    `Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (${FIRMA}, Telefon: ${TEL}, E-Mail: ${MAIL}) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist. Sie können Ihr Widerrufsrecht auch online unter ${SEITE}/widerrufen.html ausüben. Wenn Sie diese Online-Funktion nutzen, übermitteln wir Ihnen auf einem dauerhaften Datenträger (z. B. durch eine E-Mail) unverzüglich eine Eingangsbestätigung mit Informationen zum Inhalt der Widerrufserklärung sowie dem Datum und der Uhrzeit ihres Eingangs.`,
    'Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.']],
  ['Folgen des Widerrufs', [
    'Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.',
    'Haben Sie verlangt, dass die Dienstleistungen während der Widerrufsfrist beginnen soll, so haben Sie uns einen angemessenen Betrag zu zahlen, der dem Anteil der bis zu dem Zeitpunkt, zu dem Sie uns von der Ausübung des Widerrufsrechts hinsichtlich dieses Vertrags unterrichten, bereits erbrachten Dienstleistungen im Vergleich zum Gesamtumfang der im Vertrag vorgesehenen Dienstleistungen entspricht.']],
];
export const ERLOESCHEN = ['Vorzeitiges Erlöschen des Widerrufsrechts', [
  'Bei Dienstleistungen (Mix & Master, Studio Session, Podcast) erlischt das Widerrufsrecht, wenn wir die Dienstleistung vollständig erbracht haben und Sie vor Beginn ausdrücklich zugestimmt haben, dass wir vor Ablauf der Widerrufsfrist beginnen, und Ihre Kenntnis davon bestätigt haben, dass Ihr Widerrufsrecht mit vollständiger Vertragserfüllung erlischt.',
  'Bei digitalen Inhalten, die nicht auf einem körperlichen Datenträger geliefert werden (Beats), erlischt das Widerrufsrecht, wenn wir mit der Vertragserfüllung begonnen haben, nachdem Sie ausdrücklich zugestimmt haben, dass wir vor Ablauf der Widerrufsfrist beginnen, Sie Ihre Kenntnis davon bestätigt haben, dass Sie durch Ihre Zustimmung mit Beginn der Vertragserfüllung Ihr Widerrufsrecht verlieren, und wir Ihnen eine Bestätigung des Vertrags zur Verfügung gestellt haben.']];
// Anlage 2 zu Artikel 246a EGBGB
export const FORMULAR = ['(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)',
  `– An ${FIRMA}, E-Mail: ${MAIL}:`,
  '– Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)',
  '– Bestellt am (*)/erhalten am (*)', '– Name des/der Verbraucher(s)', '– Anschrift des/der Verbraucher(s)', '– Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)', '– Datum', '(*) Unzutreffendes streichen.'];

const flach = bl => bl.map(([t, a]) => `${t}\n\n${a.join('\n\n')}`).join('\n\n');
export const alsText = () => `WIDERRUFSBELEHRUNG\n\n${flach(WIDERRUF)}\n\n${flach([ERLOESCHEN])}\n\nMUSTER-WIDERRUFSFORMULAR\n\n${FORMULAR.join('\n\n')}\n\n\nALLGEMEINE GESCHÄFTSBEDINGUNGEN (Stand ${STAND})\n\n${flach(AGB)}`;

const datum = d => new Date(d).toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Berlin' });
export const lizenz = a => ({ titel: 'Normal License',
  angaben: [['Beat', a.titel], ['Lizenziert für', `${a.name}, ${a.mail}`], ['Lizenzgeber und Urheber', `Oskar Dabrowski (oskarshoota), ${FIRMA.replace(', Inhaber Oskar Dabrowski', '')}`], ['Lizenznummer', a.id], ['Datum', datum(a.bezahlt) + ' Uhr'], ['Preis', `${a.betrag} € (bezahlt)`]],
  punkte: LIZENZ, schluss: `Es gelten zusätzlich die AGB (${SEITE}/agb.html). Fragen oder Full License: ${MAIL}, ${TEL}.` });

// beat: { link, ab, da } für den automatischen Download
export function bestaetigung(a, p, beat) {
  const z = (k, v) => v ? `${k}: ${v}\n` : '', sofort = a.sofort ? `Du hast bei der Bestellung erklärt: „${EINWILLIGUNG[p.ohneDateien ? 'digital' : 'dienst']}“` : 'Du hast keine Leistung vor Ablauf der Widerrufsfrist verlangt. Ich beginne deshalb erst nach Ablauf der 14 Tage.';
  const l = beat && lizenz(a), lieferung = beat ? `${!beat.da ? 'Deine mp3 lade ich so schnell wie möglich hoch. Du bekommst sie dann über diesen Link' : beat.ab > new Date() ? `Deine mp3 kannst du ab dem ${datum(beat.ab)} Uhr hier herunterladen` : 'Deine mp3 kannst du jetzt hier herunterladen'}:\n${beat.link}\n\nDer Link funktioniert mindestens 60 Tage. Speichere die mp3 bitte bei dir. Deine Lizenz hängt als PDF an dieser E-Mail.\n\nNORMAL LICENSE\n\n${l.angaben.map(x => x.join(': ')).join('\n')}\n\n${l.punkte.map((x, i) => `${i + 1}. ${x}`).join('\n\n')}` : 'Ich melde mich bei dir.';
  return { betreff: `Deine Bestellung bei oskarshoota: ${p.name}`, text: `Hi ${a.name},

danke für deine Bestellung! Hier ist deine Vertragsbestätigung.

Auftragsnummer: ${a.id}
Bestellt am: ${datum(a.angelegt)} Uhr
Angebot: ${p.name}${p.zusatz ? ` (${p.zusatz})` : ''}
${z('Titel', a.titel)}${z('Wunschtermin', a.termin && a.termin.split('-').reverse().join('.') + ' (erst nach meiner Bestätigung verbindlich)')}${z('Dateien', a.dateien.length || '')}Gesamtpreis: ${a.betrag} € (Endpreis, bezahlt am ${datum(a.bezahlt)} Uhr)

${sofort}

${lieferung}

Bei Fragen antworte einfach auf diese E-Mail.

Oskar Dabrowski
Tontechnik Dabrowski, Idastraße 8, 44388 Dortmund
Telefon / WhatsApp: ${TEL}

----------------------------------------

${alsText()}` };
}
