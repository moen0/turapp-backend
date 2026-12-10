/**
 * Etappe 1, bonus: spørreparametre (oppgave 1.6).
 * Kjør:  npm run sjekk:1b
 */
import test from "node:test";
import assert from "node:assert/strict";
import { api } from "./felles.mjs";

test("1.6  ?sted=Lofoten filtrerer på sted", async () => {
  const { status, kropp } = await api("/hytter?sted=Lofoten");
  assert.equal(status, 200);
  assert.ok(kropp.length >= 1);
  assert.ok(kropp.every((h) => h.sted === "Lofoten"), "alle treff skal ha sted Lofoten");
});

test("1.6  ?maksPris=350 filtrerer på pris", async () => {
  const { status, kropp } = await api("/hytter?maksPris=350");
  assert.equal(status, 200);
  assert.ok(kropp.every((h) => h.prisPerNatt <= 350));
  assert.ok(kropp.length >= 1);
});

test("1.6  ?side=1&antall=2 gir to hytter, ?side=2 gir de neste", async () => {
  const side1 = await api("/hytter?side=1&antall=2");
  const side2 = await api("/hytter?side=2&antall=2");
  assert.equal(side1.status, 200);
  assert.equal(side1.kropp.length, 2);
  assert.equal(side2.kropp.length, 2);
  assert.notEqual(side1.kropp[0].slug, side2.kropp[0].slug, "side 2 skal gi andre rader");
});

test("1.6  ugyldig spørreparameter gir 400", async () => {
  const { status } = await api("/hytter?antall=abc");
  assert.equal(status, 400, "tall-parametre må valideres");
});
