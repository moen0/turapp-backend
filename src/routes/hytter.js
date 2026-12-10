/**
 * src/routes/hytter.js - HTTP-laget for ressursen "hytte".
 *
 * Rutene skal IKKE inneholde SQL eller array-fikling. De skal:
 *   1. lese inndata fra req.params / req.query / req.body
 *   2. validere
 *   3. kalle datalaget (services/)
 *   4. velge statuskode og svare med JSON
 *
 * Mønsteret for en asynkron rute - all logikk i try, alle feil til next():
 *
 *   ruter.get("/", async (req, res, next) => {
 *     try {
 *       const data = await ...;
 *       res.status(200).json(data);
 *     } catch (error) {
 *       next(error);
 *     }
 *   });
 *
 * Hvorfor next(error) og ikke res.status(500) her? Se docs/00, del 6.
 */
import { Router } from "express";
// Etappe 1: importer fra "../services/minnelager.js"
// Etappe 2: bytt importen til "../services/hytteDb.js" - og ikke én ting mer
//           skal trenge å endres i denne fila. Klarer du det?

const ruter = Router();

// TODO 1.1: GET /            -> 200 + array med alle hytter
// TODO 1.2: GET /:slug       -> 200 + én hytte, 404 hvis den ikke finnes
// TODO 1.3: POST /           -> 201 + den nye hytta
//                               400 ved ugyldig body, 409 ved duplikat slug
// TODO 1.4: PUT /:slug       -> 200 + oppdatert hytte, 400 og 404
// TODO 1.5: DELETE /:slug    -> 204 uten body, 404 hvis den ikke finnes
// TODO 1.6: GET / med spørreparametre: ?sted=, ?maksPris=, ?side=&antall=

export default ruter;
