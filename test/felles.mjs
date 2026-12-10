/**
 * Felles hjelpere og selve CRUD-spesifikasjonen.
 *
 * Testene her er kontrakten API-et ditt skal oppfylle. Les dem - de sier
 * presist hvilken statuskode og hvilken form svaret skal ha. Når alle er
 * grønne i etappe 1, skal de samme testene bli grønne i etappe 2 uten at
 * testfila endres. Det er beviset på at lagdelingen din virker.
 */
import test from "node:test";
import assert from "node:assert/strict";

export const BASE = process.env.API_BASE ?? "http://localhost:3030";
export const API = `${BASE}/api`;

/** Gjør et HTTP-kall og pakker ut status + JSON-kropp. */
export async function api(sti, valg = {}) {
  let res;
  try {
    res = await fetch(API + sti, {
      ...valg,
      headers: { "Content-Type": "application/json", ...(valg.headers ?? {}) },
    });
  } catch (error) {
    assert.fail(
      `Fikk ikke kontakt med ${BASE}. Start tjeneren i et annet terminalvindu:\n` +
      `   npm run dev\n(${error.message})`,
    );
  }
  const tekst = await res.text();
  let kropp = null;
  if (tekst) {
    try { kropp = JSON.parse(tekst); } catch { kropp = tekst; }
  }
  return { status: res.status, kropp, headere: res.headers };
}

export const testHytte = {
  slug: "test-hytta",
  navn: "Testhytta",
  sted: "Teststedet",
  beskrivelse: "Opprettet av sjekktesten. Kan slettes.",
  sengeplasser: 4,
  prisPerNatt: 450,
  hoydeMeter: 900,
  fasiliteter: ["Vedovn", "Utedo"],
  koordinater: { lat: 59.87, lng: 8.65 },
};

/** Alle CRUD-kravene. Kalles fra etappe1.test.js og etappe2.test.js. */
export function kjørCrudTester() {
  test("tjeneren svarer på GET /api/status", async () => {
    const { status, kropp } = await api("/status");
    assert.equal(status, 200);
    assert.equal(kropp.status, "oppe");
  });

  test("rydder bort test-hytta fra forrige kjøring", async () => {
    const { status } = await api("/hytter/test-hytta", { method: "DELETE" });
    assert.ok([204, 404].includes(status), `fikk ${status}, ventet 204 eller 404`);
  });

  test("1.1  GET /api/hytter gir 200 og en liste med hytter", async () => {
    const { status, kropp } = await api("/hytter");
    assert.equal(status, 200);
    assert.ok(Array.isArray(kropp), "svaret skal være en JSON-array");
    assert.ok(kropp.length >= 3, `ventet minst 3 hytter, fikk ${kropp.length}`);
    for (const felt of ["slug", "navn", "sted", "prisPerNatt", "sengeplasser", "koordinater"]) {
      assert.ok(felt in kropp[0], `hvert element mangler feltet "${felt}"`);
    }
    assert.equal(typeof kropp[0].prisPerNatt, "number", "prisPerNatt skal være et tall, ikke en streng");
    assert.equal(typeof kropp[0].koordinater.lat, "number");
    assert.ok(Array.isArray(kropp[0].fasiliteter), "fasiliteter skal være en array");
  });

  test("1.2  GET /api/hytter/fjellhytta gir 200 og riktig hytte", async () => {
    const { status, kropp } = await api("/hytter/fjellhytta");
    assert.equal(status, 200);
    assert.equal(kropp.navn, "Fjellhytta");
    assert.equal(kropp.sted, "Jotunheimen");
  });

  test("1.2  ukjent slug gir 404 med kode og melding", async () => {
    const { status, kropp } = await api("/hytter/finnes-ikke-i-det-hele-tatt");
    assert.equal(status, 404);
    assert.equal(typeof kropp?.kode, "string", "feilsvar skal ha feltet kode");
    assert.equal(typeof kropp?.melding, "string", "feilsvar skal ha feltet melding");
  });

  test("1.3  POST /api/hytter gir 201 og den nye hytta", async () => {
    const { status, kropp } = await api("/hytter", {
      method: "POST",
      body: JSON.stringify(testHytte),
    });
    assert.equal(status, 201, "ny ressurs skal svares med 201 Created");
    assert.equal(kropp.slug, "test-hytta");
    assert.equal(kropp.navn, "Testhytta");
  });

  test("1.3  den nye hytta kan hentes etterpå", async () => {
    const { status, kropp } = await api("/hytter/test-hytta");
    assert.equal(status, 200);
    assert.equal(kropp.sengeplasser, 4);
    assert.deepEqual(kropp.fasiliteter, ["Vedovn", "Utedo"]);
    assert.equal(kropp.koordinater.lng, 8.65);
  });

  test("1.3  samme slug to ganger gir 409 Conflict", async () => {
    const { status } = await api("/hytter", {
      method: "POST",
      body: JSON.stringify(testHytte),
    });
    assert.equal(status, 409);
  });

  test("1.3  manglende felt gir 400 Bad Request", async () => {
    const { status } = await api("/hytter", {
      method: "POST",
      body: JSON.stringify({ navn: "Hytte uten slug" }),
    });
    assert.equal(status, 400);
  });

  test("1.3  ugyldige verdier gir 400 (negative sengeplasser)", async () => {
    const { status } = await api("/hytter", {
      method: "POST",
      body: JSON.stringify({ ...testHytte, slug: "test-ugyldig", sengeplasser: -2 }),
    });
    assert.equal(status, 400, "valider verdiene, ikke bare at feltene finnes");
  });

  test("1.4  PUT /api/hytter/test-hytta gir 200 og endrer hytta", async () => {
    const { status, kropp } = await api("/hytter/test-hytta", {
      method: "PUT",
      body: JSON.stringify({ ...testHytte, prisPerNatt: 525, navn: "Testhytta (endret)" }),
    });
    assert.equal(status, 200);
    assert.equal(kropp.prisPerNatt, 525);

    const etter = await api("/hytter/test-hytta");
    assert.equal(etter.kropp.prisPerNatt, 525, "endringen skal være lagret");
    assert.equal(etter.kropp.navn, "Testhytta (endret)");
  });

  test("1.4  PUT med ufullstendig body gir 400", async () => {
    const { status } = await api("/hytter/test-hytta", {
      method: "PUT",
      body: JSON.stringify({ prisPerNatt: 1 }),
    });
    assert.equal(status, 400, "PUT erstatter hele ressursen og krever hele objektet");
  });

  test("1.4  PUT på ukjent slug gir 404", async () => {
    const { status } = await api("/hytter/finnes-ikke", {
      method: "PUT",
      body: JSON.stringify(testHytte),
    });
    assert.equal(status, 404);
  });

  test("1.5  DELETE /api/hytter/test-hytta gir 204 uten body", async () => {
    const { status, kropp } = await api("/hytter/test-hytta", { method: "DELETE" });
    assert.equal(status, 204, "204 No Content: sletting har ingenting å returnere");
    assert.equal(kropp, null, "204-svar skal ikke ha en kropp");
  });

  test("1.5  hytta er borte etterpå", async () => {
    const { status } = await api("/hytter/test-hytta");
    assert.equal(status, 404);
  });

  test("1.5  DELETE to ganger gir 404 andre gang", async () => {
    const { status } = await api("/hytter/test-hytta", { method: "DELETE" });
    assert.equal(status, 404);
  });
}
