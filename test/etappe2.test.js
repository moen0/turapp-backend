/**
 * Etappe 2: samme API, nå mot MySQL - pluss transaksjonen.
 *
 * Kjør:  npm run sjekk:2     (krever .env, kjørt skjema og seed)
 *
 * Testene snakker både med API-et OG rett med databasen. Det siste er med
 * vilje: det er beviset på at radene faktisk ligger i MySQL, og ikke bare i
 * en array i minnet.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { api, kjørCrudTester, testHytte } from "./felles.mjs";
import { config } from "../src/config/config.js";

kjørCrudTester();

async function dbTilkobling() {
  const mysql = await import("mysql2/promise").catch(() => {
    assert.fail("mysql2 er ikke installert. Kjør: npm install");
  });
  const { host, port, user, password, database, decimalNumbers } = config.db;
  return mysql.default.createConnection({ host, port, user, password, database, decimalNumbers });
}

test("2.4  radene kommer faktisk fra MySQL", async () => {
  const conn = await dbTilkobling();
  try {
    const [rader] = await conn.execute(
      "SELECT COUNT(*) AS antall FROM Hytte WHERE Slettet = FALSE",
    );
    const iDb = Number(rader[0].antall);
    assert.ok(iDb >= 3, `fant ${iDb} hytter i tabellen - har du kjørt npm run seed?`);

    const { kropp } = await api("/hytter");
    assert.equal(kropp.length, iDb, "API-et skal returnere like mange hytter som tabellen har");
  } finally {
    await conn.end();
  }
});

test("2.5  POST skriver en rad til tabellen, DELETE fjerner den", async () => {
  const conn = await dbTilkobling();
  try {
    await api("/hytter/test-hytta", { method: "DELETE" });

    const opprettet = await api("/hytter", {
      method: "POST",
      body: JSON.stringify(testHytte),
    });
    assert.equal(opprettet.status, 201);

    const [rader] = await conn.execute(
      "SELECT Navn, PrisPerNatt, Lat FROM Hytte WHERE Slug = ?",
      ["test-hytta"],
    );
    assert.equal(rader.length, 1, "raden skal ligge i Hytte-tabellen etter POST");
    assert.equal(rader[0].Navn, "Testhytta");
    assert.equal(Number(rader[0].PrisPerNatt), 450);
    assert.equal(Number(rader[0].Lat), 59.87, "koordinatene skal lagres i Lat/Lng");

    await api("/hytter/test-hytta", { method: "DELETE" });
    const [etter] = await conn.execute(
      "SELECT Slettet FROM Hytte WHERE Slug = ?",
      ["test-hytta"],
    );
    const borte = etter.length === 0 || Boolean(etter[0].Slettet);
    assert.ok(borte, "etter DELETE skal raden være borte (eller merket Slettet)");
  } finally {
    await conn.end();
  }
});

test("2.8  POST /api/bestillinger gir 201 og lagrer linjene", async () => {
  const { kropp: hytter } = await api("/hytter");
  const [a, b] = hytter;

  const svar = await api("/bestillinger", {
    method: "POST",
    body: JSON.stringify({
      epost: "kari@example.com",
      linjer: [
        { slug: a.slug, fraDato: "2027-02-01", tilDato: "2027-02-04", personer: 2, prisPerNatt: 1 },
        { slug: b.slug, fraDato: "2027-03-10", tilDato: "2027-03-12", personer: 3, prisPerNatt: 1 },
      ],
    }),
  });

  assert.equal(svar.status, 201, "ny bestilling skal svares med 201");
  assert.ok(Number.isInteger(svar.kropp?.bestillingId), "svaret skal inneholde bestillingId");

  const hentet = await api(`/bestillinger/${svar.kropp.bestillingId}`);
  assert.equal(hentet.status, 200);
  assert.equal(hentet.kropp.linjer.length, 2, "begge linjene skal være lagret");

  const linjeA = hentet.kropp.linjer.find((l) => l.slug === a.slug);
  assert.equal(
    Number(linjeA.prisPerNatt), a.prisPerNatt,
    "prisen skal hentes fra Hytte-tabellen, ikke fra det klienten sendte (vi sendte 1)",
  );
});

test("2.8  feil midt i bestillingen rulles tilbake - ingen halv ordre", async () => {
  const conn = await dbTilkobling();
  try {
    const [før] = await conn.execute("SELECT COUNT(*) AS antall FROM Bestilling");
    const [førLinjer] = await conn.execute("SELECT COUNT(*) AS antall FROM Bestillingslinje");

    const svar = await api("/bestillinger", {
      method: "POST",
      body: JSON.stringify({
        epost: "kari@example.com",
        linjer: [
          { slug: "fjellhytta", fraDato: "2027-04-01", tilDato: "2027-04-03", personer: 2 },
          { slug: "denne-hytta-finnes-ikke", fraDato: "2027-04-01", tilDato: "2027-04-03", personer: 2 },
        ],
      }),
    });
    assert.ok([400, 404].includes(svar.status), `ventet 400 eller 404, fikk ${svar.status}`);

    const [etter] = await conn.execute("SELECT COUNT(*) AS antall FROM Bestilling");
    const [etterLinjer] = await conn.execute("SELECT COUNT(*) AS antall FROM Bestillingslinje");
    assert.equal(
      Number(etter[0].antall), Number(før[0].antall),
      "ROLLBACK mangler: det ligger igjen en bestilling uten gyldige linjer",
    );
    assert.equal(Number(etterLinjer[0].antall), Number(førLinjer[0].antall));
  } finally {
    await conn.end();
  }
});

test("2.8  tom linjeliste gir 400, ukjent bruker gir 404", async () => {
  const tom = await api("/bestillinger", {
    method: "POST",
    body: JSON.stringify({ epost: "kari@example.com", linjer: [] }),
  });
  assert.equal(tom.status, 400);

  const ukjent = await api("/bestillinger", {
    method: "POST",
    body: JSON.stringify({
      epost: "finnes-ikke@example.com",
      linjer: [{ slug: "fjellhytta", fraDato: "2027-05-01", tilDato: "2027-05-02", personer: 1 }],
    }),
  });
  assert.equal(ukjent.status, 404);
});

test("2.x  SQL-injeksjon virker ikke", async () => {
  const stygg = encodeURIComponent("' OR '1'='1");
  const { status } = await api(`/hytter/${stygg}`);
  assert.equal(status, 404, "med prepared statements er dette bare en ukjent slug");

  const { kropp } = await api("/hytter");
  assert.ok(Array.isArray(kropp), "tabellen skal fremdeles finnes etterpå");
});
