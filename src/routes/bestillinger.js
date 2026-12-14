/**
 * src/routes/bestillinger.js - etappe 2, oppgave 2.8 og 2.9.
 *
 * Her er det sammensatte skrivingen skjer: én bestilling med flere linjer.
 * Kontrakten testene forventer står i docs/02-etappe-mysql.md.
 */
import { Router } from "express";
import { lagreBestilling, hentBestilling, hentBestillinger } from "../services/bestillingDb.js";
import { lagFeil } from "../lib/feil.js";

const ruter = Router();

ruter.post("/", async (req, res, next) => {
    try {
        const resultat = await lagreBestilling(req.body ?? {});
        res.status(201).json(resultat);
    } catch (error) {
        next(error);
    }
});

ruter.get("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id < 1) {
            throw lagFeil(400, "UGYLDIG_ID", "Bestillings-ID må være et positivt heltall.");
        }
        const bestilling = await hentBestilling(id);
        if (!bestilling) throw lagFeil(404, "BESTILLING_IKKE_FUNNET", "Fant ikke bestillingen.");
        res.status(200).json(bestilling);
    } catch (error) {
        next(error);
    }
});

// Står etter /:id, men matcher bare dersom id ikke har blitt håndtert over.
ruter.get("/", async (req, res, next) => {
    try {
        res.status(200).json(await hentBestillinger());
    } catch (error) {
        next(error);
    }
});
export default ruter;
