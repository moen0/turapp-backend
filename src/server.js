/**
 * src/server.js - selve webtjeneren.
 *
 * Denne fila er rammen rundt alt. Rekkefølgen på app.use(...) betyr noe:
 * en forespørsel går gjennom middlewarene fra topp til bunn, til én av dem
 * svarer. Les docs/00-konsepter.md, del 6, før du roter med rekkefølgen.
 */
import express from "express";
import { config } from "./config/config.js";

const app = express();

// ---------------------------------------------------------------------------
// Middleware (kjører for alle forespørsler, i denne rekkefølgen)
// ---------------------------------------------------------------------------

// GITT: enkel logging, så du ser hva som faktisk treffer tjeneren.
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();                       // uten next() stopper forespørselen her
});

// TODO 1.0: Slå på JSON-parsing, slik at req.body finnes i POST og PUT.
//           Ett linjekall. Hva skjer med req.body hvis du glemmer det?

// TODO 3.2: Tjen de statiske filene i public/ (klienten i etappe 3).
// TODO 3.4: Slå på CORS - men først etter at du har SETT feilen uten.

// ---------------------------------------------------------------------------
// Ruter
// ---------------------------------------------------------------------------

// GITT: et ferdig eksempel på en rute. Bruk mønsteret, ikke kopier innholdet.
app.get("/api/status", (req, res) => {
  res.status(200).json({
    status: "oppe",
    tid: new Date().toISOString(),
    etappe: "0",
  });
});

// TODO 0.3: Lag din første egne rute: GET /api/hei som svarer med en tekst.
//           Slett den igjen når etappe 1 er i gang.

// TODO 1.1: Monter hytteruteren på /api/hytter (se src/routes/hytter.js).
// TODO 2.8: Monter bestillingsruteren på /api/bestillinger.

// TODO 1.8: Ukjent sti under /api skal gi 404 som JSON, ikke Express' HTML-side.
//           Hvor i fila må denne ligge for å virke? Hvorfor?

// ---------------------------------------------------------------------------
// Feilhåndtering: GITT
// ---------------------------------------------------------------------------
// En middleware med FIRE parametre er en feil-middleware. Express kaller den
// når en rute har kalt next(error). Den må ligge helt til slutt.
app.use((error, req, res, next) => {
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);          // logg bare det uventede
  res.status(status).json({
    kode: error.kode ?? "SERVERFEIL",
    melding: error.melding ?? "Noe gikk galt på tjeneren.",
  });
});

app.listen(config.port, () => {
  console.log(`Tjeneren lytter på http://localhost:${config.port}`);
});
