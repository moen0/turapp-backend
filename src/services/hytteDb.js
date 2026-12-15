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
import { lagFeil } from "../lib/feil.js";

export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
});

const FELT = `
  Slug AS slug,
  Navn AS navn,
  Sted AS sted,
  Beskrivelse AS beskrivelse,
  Sengeplasser AS sengeplasser,
  PrisPerNatt AS prisPerNatt,
  HoydeMeter AS hoydeMeter,
  Fasiliteter AS fasiliteter,
  Lat AS lat,
  Lng AS lng
`;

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
  const vilkar = ["Slettet = FALSE"];
  const verdier = [];
  if (filter.sted) {
    vilkar.push("Sted LIKE ?");
    verdier.push(`%${filter.sted}%`);
  }
  if (filter.maksPris !== undefined) {
    if (!Number.isFinite(Number(filter.maksPris))) {
      const error = new Error("maksPris må være et tall.");
      error.status = 400;
      error.kode = "UGYLDIG_FILTER";
      throw error;
    }
    vilkar.push("PrisPerNatt <= ?");
    verdier.push(Number(filter.maksPris));
  }
  let sql = `SELECT ${FELT} FROM Hytte WHERE ${vilkar.join(" AND ")} ORDER BY Slug`;
  if (filter.side !== undefined || filter.antall !== undefined) {
    const side = Number(filter.side ?? 1);
    const antall = Number(filter.antall ?? 10);
    if (!Number.isInteger(side) || side < 1 || !Number.isInteger(antall) || antall < 1) {
      const error = new Error("side og antall må være positive heltall.");
      error.status = 400;
      error.kode = "UGYLDIG_FILTER";
      throw error;
    }
    sql += " LIMIT ? OFFSET ?";
    verdier.push(antall, (side - 1) * antall);
  }
  const [rader] = await pool.execute(sql, verdier);
  return rader.map(tilHytte);
}

export async function hentHytte(slug) {
  const [rader] = await pool.execute(
      `SELECT ${FELT} FROM Hytte WHERE Slug = ? AND Slettet = FALSE`,
      [slug],
  );
  return tilHytte(rader[0]);
}

export async function settInnHytte(hytte) {
  const sql = `
    INSERT INTO Hytte
      (Slug, Navn, Sted, Beskrivelse, Sengeplasser, PrisPerNatt,
       HoydeMeter, Fasiliteter, Lat, Lng)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  try {
    await pool.execute(sql, [
    hytte.slug,
    hytte.navn,
    hytte.sted,
    hytte.beskrivelse ?? "",
    hytte.sengeplasser,
    hytte.prisPerNatt,
    hytte.hoydeMeter ?? null,
    JSON.stringify(hytte.fasiliteter ?? []),
    hytte.koordinater.lat,
    hytte.koordinater.lng,
    ]);
  } catch (error) {
    if (error.code !== "ER_DUP_ENTRY") throw error;

    // Sluggen finnes. Er den gamle hytta myk-slettet, gjenbruker vi raden
    // (UNIQUE gjelder også rader med Slettet = TRUE).
    const [resultat] = await pool.execute(
      `UPDATE Hytte
       SET Navn = ?, Sted = ?, Beskrivelse = ?, Sengeplasser = ?, PrisPerNatt = ?,
           HoydeMeter = ?, Fasiliteter = ?, Lat = ?, Lng = ?, Slettet = FALSE
       WHERE Slug = ? AND Slettet = TRUE`,
      [
        hytte.navn,
        hytte.sted,
        hytte.beskrivelse ?? "",
        hytte.sengeplasser,
        hytte.prisPerNatt,
        hytte.hoydeMeter ?? null,
        JSON.stringify(hytte.fasiliteter ?? []),
        hytte.koordinater.lat,
        hytte.koordinater.lng,
        hytte.slug,
      ],
    );
    if (resultat.affectedRows === 0) {
      throw lagFeil(409, "DUPLIKAT_SLUG", "En hytte med denne sluggen finnes allerede.");
    }
  }

  return hentHytte(hytte.slug);
}

export async function oppdaterHytte(slug, hytte) {
  const sql = `
    UPDATE Hytte
    SET Navn = ?, Sted = ?, Beskrivelse = ?, Sengeplasser = ?,
        PrisPerNatt = ?, HoydeMeter = ?, Fasiliteter = ?, Lat = ?, Lng = ?
    WHERE Slug = ? AND Slettet = FALSE
  `;

  await pool.execute(sql, [
    hytte.navn,
    hytte.sted,
    hytte.beskrivelse ?? "",
    hytte.sengeplasser,
    hytte.prisPerNatt,
    hytte.hoydeMeter ?? null,
    JSON.stringify(hytte.fasiliteter ?? []),
    hytte.koordinater.lat,
    hytte.koordinater.lng,
    slug,
  ]);

  // Sjekk om hytta finnes, selv om UPDATE ikke endret noen verdier.
  return hentHytte(slug);
}

export async function slettHytte(slug) {
  const [resultat] = await pool.execute(
      "UPDATE Hytte SET Slettet = TRUE WHERE Slug = ? AND Slettet = FALSE",
      [slug],
  );
  return resultat.affectedRows > 0;
}
