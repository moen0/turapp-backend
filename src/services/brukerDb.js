/**
 * src/services/brukerDb.js - datalaget for brukere (etappe 3.7).
 *
 * Erstatter brukerlista som turappen tidligere hadde i localStorage.
 * Passordet hashes med SHA-256 i nettleseren, og bare hashen sendes hit.
 * (I leksjon 10 bytter vi til bcrypt på tjenersiden.)
 */
import { pool } from "./hytteDb.js";
import { lagFeil, krev } from "../lib/feil.js";

const GYLDIG_HASH = /^[0-9a-f]{64}$/;

function normaliserEpost(epost) {
  return typeof epost === "string" ? epost.trim().toLowerCase() : "";
}

/** Returnerer { epost, navn } ved riktig e-post og hash, ellers kastes 401. */
export async function loggInn({ epost, passordHash }) {
  const e = normaliserEpost(epost);
  krev(e && typeof passordHash === "string", "UGYLDIG_INNLOGGING",
    "E-post og passord kreves.");

  const [rader] = await pool.execute(
    "SELECT Epost AS epost, Navn AS navn, PassordHash AS passordHash FROM Bruker WHERE Epost = ?",
    [e],
  );
  // Samme melding om brukeren ikke finnes og om passordet er feil:
  // da kan ingen bruke innloggingen til å finne ut hvilke e-poster som er registrert.
  if (rader.length === 0 || rader[0].passordHash !== passordHash) {
    throw lagFeil(401, "FEIL_INNLOGGING", "Feil e-post eller passord.");
  }
  return { epost: rader[0].epost, navn: rader[0].navn };
}

/** Oppretter en ny bruker og returnerer { epost, navn }. 409 hvis e-posten finnes. */
export async function registrer({ navn, epost, passordHash }) {
  const e = normaliserEpost(epost);
  const n = typeof navn === "string" ? navn.trim() : "";
  krev(n && e && GYLDIG_HASH.test(passordHash ?? ""), "UGYLDIG_REGISTRERING",
    "Navn, e-post og passord kreves.");

  try {
    await pool.execute(
      "INSERT INTO Bruker (Epost, Navn, PassordHash) VALUES (?, ?, ?)",
      [e, n, passordHash],
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw lagFeil(409, "EPOST_FINNES", "Det finnes allerede en bruker med denne e-posten.");
    }
    throw error;
  }
  return { epost: e, navn: n };
}
