/**
 * sql/seed.js - fyller databasen med hyttene i data/hytter.json
 *
 * OPPGAVE 2.6. Denne fila er din. Kjør den med:
 *   npm run seed
 *
 * Mål: etter at skriptet har kjørt skal `SELECT * FROM Hytte;` vise de samme
 * hyttene som data/hytter.json inneholder, pluss én testbruker i Bruker.
 *
 * Krav:
 *  - Bruk prepared statements (?-plassholdere), ikke strengsammensetting.
 *  - Skriptet skal kunne kjøres to ganger uten å krasje. Velg selv hvordan:
 *    TRUNCATE først, eller INSERT ... ON DUPLICATE KEY UPDATE.
 *  - Koordinatene ligger nøstet i JSON-en ({ koordinater: { lat, lng } }) men
 *    flatt i tabellen (Lat, Lng). Du må oversette mellom formene.
 *  - Fasiliteter er en JS-array og skal inn i en JSON-kolonne. Hva må du gjøre
 *    med arrayen før den sendes til MySQL? (Hint: JSON.stringify)
 *  - Avslutt tilkoblingen til slutt, ellers henger prosessen.
 */

import { readFile } from "node:fs/promises";
// TODO 2.6: importer det du trenger fra "./../src/services/..." eller mysql2 direkte.

const hytter = JSON.parse(
  await readFile(new URL("../data/hytter.json", import.meta.url), "utf8"),
);

console.log(`Leste ${hytter.length} hytter fra data/hytter.json`);

// TODO 2.6a: koble til databasen.
// TODO 2.6b: sett inn alle hyttene.
// TODO 2.6c: sett inn testbrukeren som testene bruker:
//            Epost: kari@example.com, Navn: Kari Nordmann
//            PassordHash: SHA-256 av "hemmelig" (regn den ut i Node:
//            crypto.createHash("sha256").update("hemmelig").digest("hex"))
// TODO 2.6d: skriv ut hvor mange rader som ble satt inn, og avslutt tilkoblingen.
