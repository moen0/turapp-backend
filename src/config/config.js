/**
 * All konfigurasjon på ett sted. GITT - du trenger ikke endre denne fila.
 *
 * Poenget: ingen passord, porter eller vertsnavn skal ligge spredt i koden.
 * Verdiene kommer fra miljøvariabler, som Node leser fra .env når du starter
 * med `--env-file-if-exists=.env` (se "scripts" i package.json).
 *
 * ?? er "nullish coalescing": bruk venstre side hvis den er satt, ellers høyre.
 */
import { readFileSync } from "node:fs";

const env = process.env;

/**
 * Hvorfor TLS?
 *
 * MySQL 8 og 8.4 autentiserer med sha256-baserte plugins
 * (caching_sha2_password / sha256_password). Passordet kan da sendes på to
 * trygge måter: over en TLS-kryptert forbindelse, eller kryptert med
 * serverens offentlige RSA-nøkkel. mysql2 nekter å HENTE den nøkkelen over en
 * uklarert forbindelse - hadde noen på nettverksveien byttet ut nøkkelen,
 * kunne de dekryptert passordet. (Det er feilen "...needs the server's RSA
 * public key".)
 *
 * Vi velger TLS. MySQL lager selvsignerte sertifikater selv ved oppstart.
 * Mot localhost godtar vi det sertifikatet uten å verifisere utstederen.
 * Peker du DB_CA på serverens ca.pem (f.eks. /usr/local/mysql/data/ca.pem),
 * verifiseres sertifikatet ordentlig - slik du ville gjort mot en ekte
 * databasetjener over nettverket.
 */
const ssl = env.DB_CA
  ? { ca: readFileSync(env.DB_CA), rejectUnauthorized: true }
  : { rejectUnauthorized: false };

/** Opsjonene som gjelder uansett om du lager en pool eller én tilkobling. */
const dbFelles = {
  host: env.DB_HOST ?? "127.0.0.1",
  port: Number(env.DB_PORT ?? 3306),
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME ?? "turapp",
  ssl,

  // Uten denne kommer DECIMAL-kolonner som strenger ("390.00") i stedet for tall.
  decimalNumbers: true,
  dateStrings: ["DATE"],   // DATE-kolonner kommer som "2027-02-01", ikke som Date-objekt
};

export const config = {
  port: Number(env.PORT ?? 3030),

  // Til mysql.createPool(...) - se docs/00, del 8.
  db: {
    ...dbFelles,
    waitForConnections: true,
    connectionLimit: 10,      // maks samtidige tilkoblinger
    queueLimit: 0,            // 0 = ubegrenset kø når alle 10 er i bruk
  },

  // Til mysql.createConnection(...) - samme tilkobling, uten pool-opsjonene.
  // (createConnection klager på opsjoner den ikke kjenner.)
  dbEnkel: dbFelles,

  // Hvilken origin klienten får lov å ligge på (etappe 3).
  klientOrigin: env.KLIENT_ORIGIN ?? "http://localhost:3000",
};
