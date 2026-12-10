/**
 * public/klient.js - etappe 3.
 *
 * Her møter klienten tjeneren. Alt du skriver her handler om fire ting:
 *   1. fetch sender en HTTP-forespørsel og gir deg et promise
 *   2. promiset avvises BARE ved nettverksfeil - 404 og 500 må du sjekke selv
 *   3. svaret er tekst som må gjøres om til et JS-objekt (res.json())
 *   4. deretter oppdaterer du DOM-en
 */

// Tom streng betyr "samme origin som denne siden". Når klienten ligger et
// annet sted (oppgave 3.4), må du sette full adresse her - og da trenger du CORS.
const API = "";

const elFeil = document.querySelector("#feil");
const elStatus = document.querySelector("#status");
const elHytter = document.querySelector("#hytter");
const elKurv = document.querySelector("#kurv");

/** Kurven ligger bare i minnet. Oppdater listen etter hver endring. */
const kurv = [];

// ---------------------------------------------------------------------------
// GITT: DOM-arbeidet. Dette kan du fra leksjon 2 - fokuser på fetch-delen.
// ---------------------------------------------------------------------------
function visFeil(melding) {
  elFeil.textContent = melding ?? "";
}

function tegnHytter(hytter) {
  elHytter.replaceChildren(
    ...hytter.map((h) => {
      const li = document.createElement("li");
      li.className = "hytte";

      const tekst = document.createElement("div");
      const navn = document.createElement("h2");
      navn.textContent = h.navn;
      const detaljer = document.createElement("p");
      detaljer.textContent =
        `${h.sted} - ${h.sengeplasser} sengeplasser - ${h.prisPerNatt} kr per natt`;
      tekst.append(navn, detaljer);

      const knapp = document.createElement("button");
      knapp.textContent = "Legg i kurv";
      knapp.addEventListener("click", () => leggIKurv(h));

      li.append(tekst, knapp);
      return li;
    }),
  );
}

function tegnKurv() {
  elKurv.replaceChildren(
    ...kurv.map((linje) => {
      const li = document.createElement("li");
      li.textContent =
        `${linje.slug}: ${linje.fraDato} til ${linje.tilDato}, ${linje.personer} personer`;
      return li;
    }),
  );
}

function leggIKurv(hytte) {
  kurv.push({
    slug: hytte.slug,
    fraDato: "2027-02-01",
    tilDato: "2027-02-04",
    personer: 2,
  });
  tegnKurv();
}

// ---------------------------------------------------------------------------
// DINE OPPGAVER
// ---------------------------------------------------------------------------

/**
 * TODO 3.1: hent hyttene og tegn dem.
 *
 * Krav:
 *  - vis "Laster..." i elStatus mens kallet går
 *  - sjekk res.ok FØR du stoler på svaret, og vis { melding } fra tjeneren
 *    i elFeil hvis det er en feil
 *  - fang nettverksfeil med try/catch og gi en annen melding enn ved 4xx
 *
 * Tenk over: hvorfor holder det ikke med try/catch alene her?
 */
async function hentOgVisHytter() {
  throw new Error("Ikke implementert: hentOgVisHytter");
}

/**
 * TODO 3.5: send kurven til POST /api/bestillinger.
 *
 * Krav:
 *  - method, headers (Content-Type: application/json) og JSON.stringify i body
 *  - 201 -> vis bestillingId og tøm kurven
 *  - 400/404 -> vis meldingen fra tjeneren, behold kurven
 */
async function lagreBestilling() {
  throw new Error("Ikke implementert: lagreBestilling");
}

document.querySelector("#hent").addEventListener("click", hentOgVisHytter);
document.querySelector("#bestill").addEventListener("click", lagreBestilling);

// TODO 3.1b: kall hentOgVisHytter() med én gang siden lastes.
//            Dette er "effekten" React gjør for deg med useEffect(..., []).
