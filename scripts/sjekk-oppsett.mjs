/**
 * npm run oppsett
 *
 * Sjekker at verktøyene og databasen er på plass, og sier hva som mangler.
 * Kjør denne hver gang noe "bare ikke virker" - den tar 2 sekunder.
 */
import net from "node:net";
import { existsSync } from "node:fs";
import { config } from "../src/config/config.js";

const ok = (t) => console.log(`  OK      ${t}`);
const nei = (t, r) => console.log(`  MANGLER ${t}\n          -> ${r}`);
const info = (t) => console.log(`          ${t}`);

console.log("\nOppsett for turapp-backend\n" + "-".repeat(60));

// 1. Node
const major = Number(process.versions.node.split(".")[0]);
major >= 20
  ? ok(`Node ${process.versions.node}`)
  : nei(`Node ${process.versions.node}`, "trenger versjon 20 eller nyere");

// 2. Pakker
for (const pakke of ["express", "mysql2", "cors"]) {
  existsSync(new URL(`../node_modules/${pakke}`, import.meta.url))
    ? ok(`pakken ${pakke}`)
    : nei(`pakken ${pakke}`, "kjør: npm install");
}

// 3. .env
if (existsSync(new URL("../.env", import.meta.url))) {
  ok(".env finnes");
  config.db.user
    ? ok(`DB_USER=${config.db.user}, DB_NAME=${config.db.database}`)
    : nei("DB_USER er ikke satt", "fyll inn verdiene i .env");
} else {
  nei(".env", "kopier .env.eksempel til .env og fyll inn passordet (etappe 2)");
}

// 4. Lytter MySQL?
const portÅpen = await new Promise((løs) => {
  const s = net.connect(config.db.port, config.db.host);
  s.setTimeout(2000);
  s.on("connect", () => { s.destroy(); løs(true); });
  s.on("timeout", () => { s.destroy(); løs(false); });
  s.on("error", () => løs(false));
});
portÅpen
  ? ok(`MySQL lytter på ${config.db.host}:${config.db.port}`)
  : nei(`MySQL svarer ikke på ${config.db.host}:${config.db.port}`,
        "start MySQL (Systeminnstillinger > MySQL, eller MySQL Workbench)");

// 5. Innlogging og tabeller
if (portÅpen && config.db.user) {
  try {
    const mysql = (await import("mysql2/promise")).default;
    const { database, ...utenDatabase } = config.dbEnkel;
    const user = config.db.user;
    const conn = await mysql.createConnection(utenDatabase);
    ok(`innlogging som ${user}`);
    const [dbs] = await conn.query("SHOW DATABASES LIKE ?", [database]);
    if (dbs.length === 0) {
      nei(`databasen ${database}`, "kjør sql/01-skjema.sql (se docs/02, oppgave 2.1)");
    } else {
      ok(`databasen ${database}`);
      await conn.changeUser({ database });
      const [tabeller] = await conn.query("SHOW TABLES");
      const navn = tabeller.map((r) => Object.values(r)[0]);
      for (const t of ["Hytte", "Bruker", "Bestilling", "Bestillingslinje"]) {
        navn.includes(t) ? ok(`tabellen ${t}`) : nei(`tabellen ${t}`, "kjør sql/01-skjema.sql");
      }
      if (navn.includes("Hytte")) {
        const [rader] = await conn.query("SELECT COUNT(*) AS n FROM Hytte");
        Number(rader[0].n) > 0
          ? ok(`${rader[0].n} rader i Hytte`)
          : nei("Hytte er tom", "kjør: npm run seed (oppgave 2.6)");
      }
    }
    await conn.end();
  } catch (error) {
    nei("innlogging mot MySQL", error.message);
    if (error.code === "ER_ACCESS_DENIED_ERROR") {
      info("Brukeren finnes ikke, eller passordet i .env stemmer ikke.");
      info("Logg inn som root (/usr/local/mysql/bin/mysql -u root -p) og kjør:");
      info(`  CREATE USER IF NOT EXISTS '${config.db.user}'@'localhost' IDENTIFIED BY 'passordet-i-.env';`);
      info(`  ALTER USER '${config.db.user}'@'localhost' IDENTIFIED BY 'passordet-i-.env';`);
      info(`  GRANT ALL PRIVILEGES ON ${config.db.database}.* TO '${config.db.user}'@'localhost';`);
      info("  FLUSH PRIVILEGES;");
    }
    if (/RSA public key|sha256/i.test(error.message)) {
      info("Dette er TLS-feilen: sjekk at ssl-opsjonen i src/config/config.js er med.");
    }
  }
}

// 6. Kjører tjeneren?
try {
  const res = await fetch(`http://localhost:${config.port}/api/status`);
  res.ok ? ok(`tjeneren svarer på port ${config.port}`) : nei("tjeneren", `svarte ${res.status}`);
} catch {
  info(`(tjeneren kjører ikke på port ${config.port} - start den med npm run dev)`);
}

console.log("-".repeat(60));
console.log("MySQL-CLI på denne maskinen: /usr/local/mysql/bin/mysql\n");
