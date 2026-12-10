/**
 * src/routes/bestillinger.js - etappe 2, oppgave 2.8 og 2.9.
 *
 * Her er det sammensatte skrivingen skjer: én bestilling med flere linjer.
 * Kontrakten testene forventer står i docs/02-etappe-mysql.md.
 */
import { Router } from "express";

const ruter = Router();

// TODO 2.8: POST /          -> 201 + { bestillingId }
//                              400 ugyldig body, 404 ukjent bruker/hytte
// TODO 2.9: GET /:id        -> 200 + bestillingen med linjer nøstet inni
// TODO 2.9: GET /           -> 200 + alle bestillinger (uten linjer)

export default ruter;
