/**
 * src/services/bestillingDb.js - transaksjonen (etappe 2, oppgave 2.8).
 *
 * Dette er den viktigste funksjonen i hele repoet, konseptuelt. Å lagre en
 * bestilling er FLERE skrivinger som må lykkes eller mislykkes sammen:
 *
 *   1. finn brukeren        (SELECT - finnes den ikke: kast 404)
 *   2. INSERT INTO Bestilling
 *   3. finn id-en du nettopp lagde
 *   4. for hver linje: finn hytta (SELECT), INSERT INTO Bestillingslinje
 *   5. alt gikk bra -> commit
 *   6. noe feilet   -> rollback, og kast feilen videre
 *
 * Tre krav som er lette å gjøre feil:
 *  - Alle setningene MÅ gå på samme tilkobling. pool.execute() kan plukke
 *    ulike tilkoblinger per kall, og da er du ikke i samme transaksjon.
 *    Bruk pool.getConnection().
 *  - Prisen skal hentes fra Hytte-tabellen, ikke fra det klienten sendte.
 *    Tenk over hva en bruker med nettleserens utviklerverktøy ellers kan gjøre.
 *  - Tilkoblingen må alltid tilbake til poolen (finally + release()), ellers
 *    går tjeneren tom for tilkoblinger etter ti feil.
 */

// TODO 2.8a: importer poolen fra hytteDb.js (gjenbruk den - ikke lag en ny)
// TODO 2.8b: importer lagFeil fra ../lib/feil.js

export async function lagreBestilling({ epost, linjer }) {
  // TODO 2.8c: hent en tilkobling, start transaksjonen, gjør stegene over.
  throw new Error("Ikke implementert: lagreBestilling");
}

export async function hentBestilling(id) {
  // TODO 2.9: returner { bestillingId, epost, bestilt, linjer: [...] } eller null.
  //           To spørringer er helt greit. Alternativt én JOIN - men da må du
  //           sette sammen de nøstede linjene i JS. Prøv begge og se hva du
  //           synes er lettest å lese.
  throw new Error("Ikke implementert: hentBestilling");
}

export async function hentBestillinger() {
  // TODO 2.9: alle bestillinger, uten linjer.
  throw new Error("Ikke implementert: hentBestillinger");
}
