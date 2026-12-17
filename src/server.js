/**
 * src/server.js - selve webtjeneren.
 *
 * Denne fila er rammen rundt alt. Rekkefølgen på app.use(...) betyr noe:
 * en forespørsel går gjennom middlewarene fra topp til bunn, til én av dem
 * svarer. Les docs/00-konsepter.md, del 6, før du roter med rekkefølgen.
 */
import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { config } from "./config/config.js";
import hytteruter from "./routes/hytter.js";
import bestillingsruter from "./routes/bestillinger.js";
import brukerruter from "./routes/brukere.js";

const app = express();

// ---------------------------------------------------------------------------
// Middleware (kjører for alle forespørsler, i denne rekkefølgen)
// ---------------------------------------------------------------------------

// GITT: enkel logging, så du ser hva som faktisk treffer tjeneren.
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();                       // uten next() stopper forespørselen her
});

app.use(express.json());

app.use(express.static(fileURLToPath(new URL("../public", import.meta.url))));
app.use(cors({ origin: config.klientOrigin }));
app.use("/api", (req, res, next) => {
  if (["POST", "PUT", "PATCH"].includes(req.method) && !req.is("application/json")) {
    return res.status(400).json({ kode: "MANGLER_JSON", melding: "Bruk Content-Type: application/json." });
  }
  next();
});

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

app.get("/api/hei/:navn", (req, res) => {
  console.log(req.method, req.path, req.query, req.params);
  res.json({ melding: "Hei" });
});



app.use("/api/hytter", hytteruter);
app.use("/api/bestillinger", bestillingsruter);
app.use("/api", brukerruter);

app.use("/api", (req, res) => {
  res.status(404).json({ kode: "IKKE_FUNNET", melding: "Ukjent API-sti." });
});

// ---------------------------------------------------------------------------
// Feilhåndtering: GITT
// ---------------------------------------------------------------------------
// En middleware med FIRE parametre er en feil-middleware. Express kaller den
// når en rute har kalt next(error). Den må ligge helt til slutt.
app.use((error, req, res, next) => {
    if (error.type === "entity.parse.failed") {
    return res.status(400).json({ kode: "UGYLDIG_JSON", melding: "Kroppen er ikke gyldig JSON." });
  }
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
