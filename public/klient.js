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

async function hentOgVisHytter() {
    elStatus.textContent = "Laster...";
    visFeil("");

    try {
        const res = await fetch(`${API}/api/hytter`);
        const data = await res.json();

        if (!res.ok) {
            visFeil(data.melding ?? `Forespørselen feilet (${res.status}).`);
            elStatus.textContent = "";
            return;
        }

        tegnHytter(data);
        elStatus.textContent = `${data.length} hytter lastet.`;
    } catch (error) {
        elStatus.textContent = "";
        visFeil(`Får ikke kontakt med tjeneren: ${error.message}`);
    }
}

async function lagreBestilling() {
    visFeil("");

    try {
        const res = await fetch(`${API}/api/bestillinger`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                epost: "kari@example.com",
                linjer: kurv,
            }),
        });

        const data = await res.json();

        if (!res.ok) {
            visFeil(data.melding ?? `Bestillingen feilet (${res.status}).`);
            return;
        }

        elStatus.textContent = `Bestilling ${data.bestillingId} lagret.`;
        kurv.length = 0;
        tegnKurv();
    } catch (error) {
        visFeil(`Får ikke kontakt med tjeneren: ${error.message}`);
    }
}

hentOgVisHytter();

document.querySelector("#hent").addEventListener("click", hentOgVisHytter);
document.querySelector("#bestill").addEventListener("click", lagreBestilling);

// TODO 3.1b: kall hentOgVisHytter() med én gang siden lastes.
//            Dette er "effekten" React gjør for deg med useEffect(..., []).
