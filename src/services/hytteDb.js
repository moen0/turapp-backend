/**
 * src/services/hytteDb.js - datalaget mot MySQL (etappe 2).
 *
 * Samme fem funksjoner som minnelager.js, samme returverdier - men nå med SQL.
 * Når denne fila er ferdig, skal routes/hytter.js virke uendret bortsett fra
 * én importlinje. Det er hele poenget med å ha et datalag.
 *
 * Regler:
 *  - Alltid pool.execute(sql, [verdier]) med ?-plassholdere. Aldri "..." + verdi.
 *  - Ingen HTTP-begreper her inne. Bare data, null, og kastede feil.
 */
import mysql from "mysql2/promise";
import { config } from "../config/config.js";
// import { lagFeil } from "../lib/feil.js";

// TODO 2.3: Lag poolen her - én gang, på modulnivå. Hvorfor ikke inne i
//           funksjonene? (Les docs/00, del 8, om tilkoblingspool.)
// export const pool = ...

/**
 * GITT: oversettelsen mellom tabellrad og JSON-objekt.
 *
 * Dette er "impedance mismatch" i praksis: databasen har flate kolonner
 * (Lat, Lng) og tekst i JSON-kolonner, mens klienten vil ha nøstede objekter
 * ({ koordinater: { lat, lng } }). Noen må oversette. Her gjør datalaget det,
 * slik at resten av koden ser samme form som i etappe 1.
 */
export function tilHytte(rad) {
  if (!rad) return null;
  return {
    slug: rad.slug,
    navn: rad.navn,
    sted: rad.sted,
    beskrivelse: rad.beskrivelse,
    sengeplasser: rad.sengeplasser,
    prisPerNatt: Number(rad.prisPerNatt),
    hoydeMeter: rad.hoydeMeter,
    // mysql2 gir JSON-kolonner ferdig parset, men en gammel rad kan være tekst
    fasiliteter: typeof rad.fasiliteter === "string"
      ? JSON.parse(rad.fasiliteter)
      : (rad.fasiliteter ?? []),
    koordinater: { lat: Number(rad.lat), lng: Number(rad.lng) },
  };
}

// Tips: skriv SELECT-lista én gang og gjenbruk den, med AS-aliaser som gir
// camelCase ut av databasen:
//   const FELT = `Slug AS slug, Navn AS navn, ... Lat AS lat, Lng AS lng`;

export async function hentHytter(filter = {}) {
  // TODO 2.4
  throw new Error("Ikke implementert: hentHytter (db)");
}

export async function hentHytte(slug) {
  // TODO 2.4 - returner tilHytte(rad) eller null
  throw new Error("Ikke implementert: hentHytte (db)");
}

export async function settInnHytte(hytte) {
  // TODO 2.5 - INSERT. Hva ligger i resultatet? (ResultSetHeader: insertId,
  //            affectedRows). Hva gjør du hvis Slug finnes fra før?
  //            MySQL kaster da en feil med code === "ER_DUP_ENTRY".
  throw new Error("Ikke implementert: settInnHytte (db)");
}

export async function oppdaterHytte(slug, hytte) {
  // TODO 2.5 - UPDATE. affectedRows === 0 betyr at slug ikke finnes -> null.
  //            Pass på: affectedRows kan være 0 også når raden finnes men
  //            ingenting endret seg. Hvordan vil du håndtere det?
  throw new Error("Ikke implementert: oppdaterHytte (db)");
}

export async function slettHytte(slug) {
  // TODO 2.5 - velg hard sletting (DELETE) eller myk (Slettet = TRUE).
  //            Begrunn valget i rapporten. Hva skjer med en bestilling som
  //            peker på hytta, hvis du velger DELETE?
  throw new Error("Ikke implementert: slettHytte (db)");
}
