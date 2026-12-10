/**
 * Etappe 3: klienten, CORS og standardisert feilformat.
 * Kjør:  npm run sjekk:3
 */
import test from "node:test";
import assert from "node:assert/strict";
import { api, BASE } from "./felles.mjs";

test("3.2  tjeneren serverer klienten på /", async () => {
  const res = await fetch(BASE + "/");
  assert.equal(res.status, 200);
  assert.match(
    res.headers.get("content-type") ?? "", /text\/html/,
    "public/index.html skal serveres av express.static",
  );
});

test("3.4  CORS: svaret har Access-Control-Allow-Origin", async () => {
  const res = await fetch(`${BASE}/api/hytter`, {
    headers: { Origin: "http://localhost:3000" },
  });
  const tillatt = res.headers.get("access-control-allow-origin");
  assert.ok(tillatt, "mangler CORS-headeren - klienten på en annen port blir blokkert");
  assert.ok(
    tillatt === "*" || tillatt === "http://localhost:3000",
    `fikk "${tillatt}"`,
  );
});

test("3.4  CORS: preflight (OPTIONS) svarer med tillatte metoder", async () => {
  const res = await fetch(`${BASE}/api/hytter`, {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:3000",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  assert.ok([200, 204].includes(res.status), `preflight ga ${res.status}`);
  assert.match(
    res.headers.get("access-control-allow-methods") ?? "", /POST/,
    "preflight-svaret skal si at POST er tillatt",
  );
});

test("3.6  alle feilsvar har samme form: { kode, melding }", async () => {
  const tilfeller = [
    ["/hytter/finnes-ikke", {}],
    ["/finnes-ikke-i-api-et", {}],
    ["/hytter", { method: "POST", body: JSON.stringify({}) }],
  ];
  for (const [sti, valg] of tilfeller) {
    const { status, kropp } = await api(sti, valg);
    assert.ok(status >= 400, `${sti} skulle gitt en feilkode, ga ${status}`);
    assert.equal(typeof kropp?.kode, "string", `${sti}: mangler kode`);
    assert.equal(typeof kropp?.melding, "string", `${sti}: mangler melding`);
  }
});
