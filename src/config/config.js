/**
 * All konfigurasjon på ett sted. GITT - du trenger ikke endre denne fila.
 *
 * Poenget: ingen passord, porter eller vertsnavn skal ligge spredt i koden.
 * Verdiene kommer fra miljøvariabler, som Node leser fra .env når du starter
 * med `--env-file-if-exists=.env` (se "scripts" i package.json).
 *
 * ?? er "nullish coalescing": bruk venstre side hvis den er satt, ellers høyre.
 */
const env = process.env;

export const config = {
  port: Number(env.PORT ?? 3030),

  db: {
    host: env.DB_HOST ?? "127.0.0.1",
    port: Number(env.DB_PORT ?? 3306),
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME ?? "turapp",

    // Pool-innstillinger (etappe 2):
    waitForConnections: true,
    connectionLimit: 10,      // maks samtidige tilkoblinger
    queueLimit: 0,            // 0 = ubegrenset kø når alle 10 er i bruk

    // Uten denne kommer DECIMAL-kolonner som strenger ("390.00") i stedet for tall.
    decimalNumbers: true,
  },

  // Hvilken origin klienten får lov å ligge på (etappe 3).
  klientOrigin: env.KLIENT_ORIGIN ?? "http://localhost:3000",
};
