// Schutz-Köpfe für alle Seiten. Läuft bei jedem Deploy (netlify.toml) und erlaubt nur die Skripte, die wirklich in den Seiten stehen.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { hash } from '../netlify/lib/schutz.mjs';
// Der feste Eintrag ist das „Powered by Netlify“-Zeichen, das zum kostenlosen Tarif gehört
const P = new URL('../public/', import.meta.url), skripte = new Set(["'sha256-BkKP2XO6WOEc3kXOiLr2ZoY83hamalKjPY9xBcbXVuw='"]);
for (const f of readdirSync(P).filter(f => f.endsWith('.html'))) {
  const h = readFileSync(new URL(f, P), 'utf8');
  if (/<[^>]+\son[a-z]+\s*=/i.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) throw new Error(`${f}: onclick und Ähnliches wird vom Browser-Schutz blockiert`);
  for (const [, attr, js] of h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) if (js.trim() && !/application\/(ld\+)?json/.test(attr)) skripte.add(hash(js));
}
export const KOEPFE = {
  'Content-Security-Policy': `default-src 'self'; script-src 'self' ${[...skripte].join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://*.r2.cloudflarestorage.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), usb=(), serial=(), bluetooth=(), browsing-topics=()',
};
if (process.argv[1]?.endsWith('kopf.mjs')) { writeFileSync(new URL('_headers', P), `/*\n${Object.entries(KOEPFE).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n`); console.log(`${skripte.size} Skripte freigegeben`); }
