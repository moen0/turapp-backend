/**
 * src/services/minnelager.js - "databasen" i etappe 1: en vanlig JS-array.
 *
 * Poenget med etappe 1 er HTTP og REST, ikke SQL. Derfor ligger dataene i
 * minnet. Merk konsekvensen: alt du legger inn forsvinner når tjeneren
 * starter på nytt. Det er nettopp dét etappe 2 fikser.
 */
import { readFile } from "node:fs/promises";

const fil = new URL("../../data/hytter.json", import.meta.url);

// structuredClone gir en dyp kopi, så vi aldri endrer selve JSON-fila
// gjennom referanser. Prøv å fjerne den og se hva som skjer.
const hytter = structuredClone(JSON.parse(await readFile(fil, "utf8")));

/**
 * Alle funksjonene under er dine å skrive (oppgave 1.1-1.6).
 * De skal være "dumme": ingen HTTP-koder, ingen res/req. Bare data inn og ut.
 *
 * Returverdiene er en avtale mellom datalaget og ruta:
 *   finnes ikke  -> null          (ruta gjør det om til 404)
 *   duplikat     -> kast en feil  (ruta gjør det om til 409)
 * Se src/lib/feil.js.
 */

export async function hentHytter(filter = {}) {
  // TODO 1.1 (og 1.6 for filter/paginering)
  throw new Error("Ikke implementert: hentHytter");
}

export async function hentHytte(slug) {
  // TODO 1.2 - returner hytta, eller null
  throw new Error("Ikke implementert: hentHytte");
}

export async function settInnHytte(hytte) {
  // TODO 1.3 - legg til og returner den nye hytta
  throw new Error("Ikke implementert: settInnHytte");
}

export async function oppdaterHytte(slug, hytte) {
  // TODO 1.4 - erstatt og returner, eller null hvis slug ikke finnes
  throw new Error("Ikke implementert: oppdaterHytte");
}

export async function slettHytte(slug) {
  // TODO 1.5 - returner true hvis noe ble slettet, ellers false
  throw new Error("Ikke implementert: slettHytte");
}

// Tenk over: hvorfor er disse funksjonene `async` når arrayen ligger i minnet
// og ingenting venter på noe? (Hint: hva må endres i routes/hytter.js når du
// bytter til databasen i etappe 2, hvis de IKKE var async?)
