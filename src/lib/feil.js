/**
 * Hjelper for feil med HTTP-statuskode. GITT.
 *
 * Idéen: datalaget og valideringen vet HVA som er galt, men ikke hvordan det
 * skal svares over HTTP. De kaster en feil med en statuskode på seg, og
 * feil-middlewaren i server.js gjør den om til et JSON-svar.
 *
 *   throw lagFeil(404, "HYTTE_IKKE_FUNNET", `Fant ingen hytte med slug "${slug}".`);
 */
export function lagFeil(status, kode, melding) {
  const feil = new Error(melding);
  feil.status = status;
  feil.kode = kode;
  feil.melding = melding;
  return feil;
}

/** Kaster 400 hvis `betingelse` er falsk. Nyttig i validering. */
export function krev(betingelse, kode, melding) {
  if (!betingelse) throw lagFeil(400, kode, melding);
}
