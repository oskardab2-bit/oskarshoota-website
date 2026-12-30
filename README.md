# oskarshoota Website

Statische Website (Ordner `public/`), gehostet auf Netlify.
Eine GitHub Action (`.github/workflows/update.yml`) prüft jeden Tag die Spotify-Playlist
„Mix/Master/Rec/Prod by oskarshoota“ und aktualisiert `public/refs.json` samt Covern.
Songs, die aus der Playlist verschwinden, verschwinden auch von der Website.
Manuell auslösen: Tab „Actions“ → „Referenzen aktualisieren“ → „Run workflow“.

## Bestellen und Bezahlen

`public/bestellen.html` (Angaben, Bemerkungen, bis zu 25 Audiodateien) → Stripe-Bezahlseite → `public/danke.html`.
Preise und Grenzen stehen in `public/produkte.mjs`. Bei Preisänderungen auch `public/index.html` anpassen, der Test prüft das.

- `netlify/functions/auftrag-start.mjs` legt den Auftrag an und gibt Upload-Links aus. Die Dateien gehen direkt in den Speicher (Cloudflare R2).
- `netlify/functions/bezahlen.mjs` öffnet die Bezahlseite.
- `netlify/functions/stripe-webhook.mjs` bekommt die Zahlung gemeldet, sichert die Dateien und schickt Oskar eine E-Mail.
- `netlify/functions/auftrag.mjs` ist die private Seite mit Angaben und Downloads. Der Link steht in der Benachrichtigung.

Testen ohne Konten: `node test/test.mjs`. Zum Durchklicken: `node test/lokal.mjs`.

Einrichtung:
1. **R2:** Bucket anlegen (nicht öffentlich). CORS: Origin `https://oskarshoota.netlify.app`, Methode `PUT`, Header `content-type`. Löschregeln: `neu/` nach 14 Tagen, `bezahlt/` nach 90 Tagen. API-Token nur für diesen Bucket, „Object Read & Write“.
2. **Stripe:** Karten, Apple Pay, PayPal, Klarna und Banküberweisung einschalten, dazu E-Mail-Belege. Webhook auf `https://oskarshoota.netlify.app/api/stripe-webhook` mit `checkout.session.completed` und `checkout.session.async_payment_succeeded`.
3. **Netlify:** Umgebungsvariablen: `R2_URL` (S3 API mit Bucket), `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`. Nie ins Repo schreiben.

## AGB, Widerruf und Bestätigungsmails

- Texte stehen in `netlify/lib/recht.mjs`. Nach Änderungen `node werkzeug/recht.mjs` ausführen, das baut `agb.html` und `widerruf.html` neu. Den Wortlaut der Widerrufsbelehrung nicht ändern, er ist das gesetzliche Muster (Anlage 1 zu Art. 246a EGBGB).
- `public/widerrufen.html` und `netlify/functions/widerruf.mjs` sind die Widerrufsfunktion nach § 356a BGB.
- Bestätigungen an Kunden gehen über Gmail. Dafür in Netlify `MAIL_USER` und `MAIL_APP_PASSWORT` (Google-App-Passwort) eintragen. Auch die Meldungen an Oskar laufen darüber. Klappt das nicht, meldet Stripe den Fehler und versucht es drei Tage lang weiter.

## Beats: automatischer Download

- Nach der Zahlung bekommt der Käufer mp3 und Lizenz (PDF) auf der Dankeseite und per E-Mail. Ohne Zustimmung zur sofortigen Lieferung wird der Download erst nach der Widerrufsfrist frei.
- Die mp3s liegen privat in R2 unter `beats/<YouTube-ID>.mp3`, nie in diesem öffentlichen Repo.
- Neuer Beat auf der Startseite: mp3 unter https://oskarshoota.netlify.app/api/beats hochladen (der persönliche Link kommt per E-Mail an Oskar). Fehlt sie beim Kauf, bekommt Oskar eine Warnung mit Link zum Hochladen.
- Lizenztext und Streamgrenze stehen in `netlify/lib/recht.mjs` (`LIZENZ`). Danach `node werkzeug/recht.mjs` ausführen.

## Sicherheit

- Jede Schnittstelle läuft durch `schutz()` in `netlify/lib/schutz.mjs`: keine Anfragen von fremden Seiten, keine internen Fehlertexte.
- Der Browser führt nur Skripte aus, die beim Veröffentlichen schon in den Seiten standen. `werkzeug/kopf.mjs` berechnet das bei jedem Deploy neu und schreibt `public/_headers` (nicht im Repo). Keine `onclick="…"`-Attribute benutzen, die werden blockiert.
- Meldungen an Oskar nie über ein öffentliches Formular schicken. Sonst kann jeder falsche Zahlungen melden.
- Uploads: Die Dateigröße ist im Link mitunterschrieben, dazu Grenzen pro Besucher und Tag (`auftrag-start.mjs`).
