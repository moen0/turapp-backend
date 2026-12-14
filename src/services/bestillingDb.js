import { pool } from "./hytteDb.js";
import { lagFeil } from "../lib/feil.js";

export async function lagreBestilling({ epost, linjer }) {
  if (typeof epost !== "string" || !epost.trim() || !Array.isArray(linjer) || linjer.length === 0) {
    throw lagFeil(400, "UGYLDIG_BESTILLING", "E-post og minst én bestillingslinje kreves.");
  }
  for (const linje of linjer) {
    const fra = new Date(`${linje?.fraDato}T00:00:00Z`);
    const til = new Date(`${linje?.tilDato}T00:00:00Z`);
    if (!linje || typeof linje.slug !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(linje.fraDato) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(linje.tilDato) ||
        Number.isNaN(fra.getTime()) || Number.isNaN(til.getTime()) ||
        fra.toISOString().slice(0, 10) !== linje.fraDato ||
        til.toISOString().slice(0, 10) !== linje.tilDato || til <= fra ||
        !Number.isInteger(Number(linje.personer)) || Number(linje.personer) < 1) {
      throw lagFeil(400, "UGYLDIG_BESTILLING", "En eller flere bestillingslinjer er ugyldige.");
    }
  }
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [brukere] = await connection.execute(
        "SELECT BrukerId FROM Bruker WHERE Epost = ?",
        [epost],
    );
    if (brukere.length === 0) {
      throw lagFeil(404, "BRUKER_IKKE_FUNNET", "Fant ikke brukeren.");
    }

    const [bestilling] = await connection.execute(
        "INSERT INTO Bestilling (BrukerId) VALUES (?)",
        [brukere[0].BrukerId],
    );
    const bestillingId = bestilling.insertId;

    for (let i = 0; i < linjer.length; i++) {
      const linje = linjer[i];

      const [hytter] = await connection.execute(
          `SELECT HytteId, PrisPerNatt, Sengeplasser
         FROM Hytte WHERE Slug = ? AND Slettet = FALSE`,
          [linje.slug],
      );
      if (hytter.length === 0) {
        throw lagFeil(404, "HYTTE_IKKE_FUNNET", "Fant ikke hytta.");
      }

      const hytte = hytter[0];
      if (linje.personer > hytte.Sengeplasser) {
        throw lagFeil(400, "FOR_MANGE_PERSONER", "For mange personer for hytta.");
      }

      await connection.execute(
          `INSERT INTO Bestillingslinje
          (BestillingId, LinjeNr, HytteId, FraDato, TilDato, Personer, PrisPerNatt)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            bestillingId,
            i + 1,
            hytte.HytteId,
            linje.fraDato,
            linje.tilDato,
            linje.personer,
            hytte.PrisPerNatt,
          ],
      );
    }

    await connection.commit();
    return { bestillingId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function hentBestilling(id) {
  const [bestillinger] = await pool.execute(
    `SELECT b.BestillingId AS bestillingId, br.Epost AS epost, b.Bestilt AS bestilt
     FROM Bestilling b JOIN Bruker br ON br.BrukerId = b.BrukerId
     WHERE b.BestillingId = ?`, [id],
  );
  if (bestillinger.length === 0) return null;
  const [linjer] = await pool.execute(
    `SELECT bl.LinjeNr AS linjeNr, h.Slug AS slug, h.Navn AS navn,
            bl.FraDato AS fraDato, bl.TilDato AS tilDato,
            bl.Personer AS personer, bl.PrisPerNatt AS prisPerNatt
     FROM Bestillingslinje bl JOIN Hytte h ON h.HytteId = bl.HytteId
     WHERE bl.BestillingId = ? ORDER BY bl.LinjeNr`, [id],
  );
  return { ...bestillinger[0], linjer };
}

export async function hentBestillinger() {
  const [rader] = await pool.execute(
    `SELECT b.BestillingId AS bestillingId, br.Epost AS epost, b.Bestilt AS bestilt
     FROM Bestilling b JOIN Bruker br ON br.BrukerId = b.BrukerId
     ORDER BY b.BestillingId DESC`,
  );
  return rader;
}
