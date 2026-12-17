/**
 * src/routes/brukere.js - innlogging og registrering (etappe 3.7).
 *
 *   POST /api/innlogging  { epost, passordHash }        -> 200 { epost, navn } | 401
 *   POST /api/brukere     { navn, epost, passordHash }  -> 201 { epost, navn } | 409
 *
 * E-post og passord sendes alltid i kroppen, aldri i URL-en: URL-er havner i
 * logger og nettleserhistorikk. Svaret inneholder aldri passordhashen.
 */
import { Router } from "express";
import { loggInn, registrer } from "../services/brukerDb.js";

const ruter = Router();

ruter.post("/innlogging", async (req, res, next) => {
  try {
    res.status(200).json(await loggInn(req.body ?? {}));
  } catch (error) {
    next(error);
  }
});

ruter.post("/brukere", async (req, res, next) => {
  try {
    res.status(201).json(await registrer(req.body ?? {}));
  } catch (error) {
    next(error);
  }
});

export default ruter;
