# Etappe 2 - MySQL og transaksjoner (leksjon 8)

**Mål:** samme API som i etappe 1, nå mot MySQL - pluss en sammensatt skriving
i en transaksjon.
**Tid:** 5-8 timer.
**Dekker:** arbeidskrav 3, leksjon 8 (oppgave 1 og 4).

Når du er ferdig skal dette være grønt:

```bash
npm run sjekk:2
```

---

## 2.1 Koble deg til MySQL

MySQL 8.4 kjører alt på maskinen din, men CLI-en ligger utenfor `PATH`:

```bash
/usr/local/mysql/bin/mysql -u root -p
```

Vil du slippe den lange stien:

```bash
echo 'export PATH="/usr/local/mysql/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
mysql --version
```

MySQL Workbench virker like godt hele veien, hvis du heller vil klikke.

### Lag en egen databasebruker

Ikke bruk `root` fra applikasjonen. Som `root`:

```sql
CREATE USER 'turapp'@'localhost' IDENTIFIED BY 'velg-et-passord';
GRANT ALL PRIVILEGES ON turapp.* TO 'turapp'@'localhost';
FLUSH PRIVILEGES;
```

**Konsept:** *least privilege*. Applikasjonsbrukeren får rettigheter på én
database, ikke på hele tjeneren. Lekker passordet, er skaden avgrenset.

### .env

```bash
cp .env.eksempel .env
```

Fyll inn passordet. `.env` er i `.gitignore` - sjekk med `git status` at den
ikke dukker opp. Kjør `npm run oppsett` og se at innloggingen er OK.

**Konsept:** hemmeligheter hører til i miljøet, ikke i koden. Node leser fila
med `--env-file-if-exists=.env` (se `package.json`), og `process.env` er det
koden ser.

### Hvis du får feil om «server's RSA public key»

```
Server requested authentication using sha256_password, which needs the
server's RSA public key. ... set allowPublicKeyRetrieval to true ...
```

Dette er verdt å forstå, for det er et ekte sikkerhetsvalg og ikke bare støy.

MySQL 8 autentiserer med sha256-baserte plugins. Passordet kan sendes trygt på
to måter: **over TLS**, eller **kryptert med serverens offentlige RSA-nøkkel**.
Hvis klienten ikke har nøkkelen, må den hentes - men å hente den over en
ukryptert forbindelse er usikkert: en angriper på nettverksveien kan levere sin
egen nøkkel, dekryptere passordet med sin private nøkkel og sende videre. Derfor
nekter mysql2 som standard.

| Mulighet | Vurdering |
|----------|-----------|
| **TLS** (`ssl`-opsjonen) | Det vi gjør. Hele forbindelsen krypteres, nøkkelbyttet blir unødvendig |
| `allowPublicKeyRetrieval: true` | Virker, men slår av nettopp det vernet. Greit på egen maskin, dårlig vane |
| `serverPublicKey` | Riktig når du har nøkkelen på forhånd - vanlig i produksjon |
| Bytte til `mysql_native_password` | Gammelt råd fra MySQL 5-tiden. Plugin-en er **avskiltet og slått av** i MySQL 8.4 |

`src/config/config.js` setter derfor:

```js
ssl: { rejectUnauthorized: false }   // localhost: godta det selvsignerte sertifikatet
```

MySQL lager selvsignerte sertifikater selv ved oppstart. Mot en ekte tjener over
nettverket ville du verifisert dem: sett `DB_CA=/usr/local/mysql/data/ca.pem` i
`.env`, så bruker konfigurasjonen `rejectUnauthorized: true` med den CA-fila.
Prøv begge og se at det virker.

### Hvis du får ERROR 1045 «Access denied»

Da er TLS i orden, men brukeren finnes ikke eller passordet er et annet enn det
i `.env`. Som root:

```sql
ALTER USER 'turapp'@'localhost' IDENTIFIED BY 'samme-som-i-.env';
GRANT ALL PRIVILEGES ON turapp.* TO 'turapp'@'localhost';
FLUSH PRIVILEGES;
```

Merk `@'localhost'`: brukeren `'turapp'@'localhost'` og `'turapp'@'%'` er to
*forskjellige* brukere i MySQL. Tilgang er knyttet til par av brukernavn og
vertsnavn.

## 2.2 Kjør skjemaet

```bash
/usr/local/mysql/bin/mysql -u turapp -p < sql/01-skjema.sql
```

Les fila først. Den har fem spørsmål i kommentarene - svar på dem før du går
videre, de kommer igjen på muntlig. Kontroller etterpå:

```sql
USE turapp; SHOW TABLES; DESCRIBE Hytte;
```

## 2.3 Din første spørring fra Node

Lag en midlertidig fil `skrap.js` (den er i `.gitignore`-ånden, slett den
etterpå) og prøv:

```js
import mysql from "mysql2/promise";
import { config } from "./src/config/config.js";

const conn = await mysql.createConnection({
  host: config.db.host, user: config.db.user,
  password: config.db.password, database: config.db.database,
});
const resultat = await conn.execute("SELECT 1 + 1 AS sum");
console.log(resultat);          // se på HELE strukturen
await conn.end();
```

Kjør med `node --env-file=.env skrap.js`.

**Konsept:** resultatet er `[rader, felter]`. Skriv ut begge. Deretter: hvorfor
`const [rader] = await ...` er det du vil skrive i praksis.

Prøv også dette, og legg merke til feilmeldingen du får:

```js
await conn.execute("SELECT * FROM Hytte WHERE Slug = ?", ["sjobua"]);
await conn.execute("SELECT * FROM Finnesikke");            // ER_NO_SUCH_TABLE
```

## 2.4 Pool og lesefunksjonene

Nå til `src/services/hytteDb.js`.

1. Lag poolen på modulnivå (TODO 2.3). **Konsept:** én pool per prosess. Lager
   du en tilkobling per forespørsel, betaler du oppkobling + autentisering hver
   gang, og du mister kontrollen over hvor mange tilkoblinger databasen får.
2. Skriv `hentHytter()` og `hentHytte(slug)` med `pool.execute` og
   `?`-plassholdere. Bruk `tilHytte()` som alt ligger der.
3. Bytt importlinja i `src/routes/hytter.js` fra `minnelager.js` til
   `hytteDb.js`.

Kjør `npm run sjekk:2`. De to første CRUD-testene skal bli grønne uten at du
har endret noe i rutefila. **Det er lagdelingen som beviser seg.**

<details>
<summary>Hint: AS-aliaser sparer deg for mye arbeid</summary>

```js
const FELT = `
  Slug AS slug, Navn AS navn, Sted AS sted, Beskrivelse AS beskrivelse,
  Sengeplasser AS sengeplasser, PrisPerNatt AS prisPerNatt,
  HoydeMeter AS hoydeMeter, Fasiliteter AS fasiliteter, Lat AS lat, Lng AS lng`;
```

Da passer radene rett inn i `tilHytte()`. Alternativet er å mappe
`rad.PrisPerNatt` manuelt hver gang.
</details>

## 2.5 Skrivefunksjonene

`settInnHytte`, `oppdaterHytte`, `slettHytte`.

**Krav og konsepter:**

| Du må håndtere | Hvordan | Konsept |
|----------------|---------|---------|
| INSERT-resultatet | `const [res] = await pool.execute(...)` gir `res.insertId` og `res.affectedRows` | `ResultSetHeader` - skriving returnerer ikke rader |
| Duplikat `Slug` | MySQL kaster en feil med `error.code === "ER_DUP_ENTRY"` | Databasens `UNIQUE` er den siste forsvarslinja. Hvorfor holder det ikke å sjekke med en SELECT først? (Hint: to samtidige forespørsler) |
| Ukjent slug i UPDATE | `affectedRows === 0` → returner `null` → 404 | Avtalen mellom lag |
| Arrayen `fasiliteter` | `JSON.stringify(...)` inn i JSON-kolonnen | JSON-kolonner tar tekst inn, men gir ferdig parset objekt ut |
| Sletting | DELETE, eller `UPDATE ... SET Slettet = TRUE` | Myk sletting: bestillinger kan peke på hytta. Velg og begrunn |

Når alt er grønt i `npm run sjekk:2` for CRUD-delen, har du levert leksjon 8,
oppgave 4.

## 2.6 Seeding

Skriv `sql/seed.js` ferdig (TODO-ene står i fila) og kjør `npm run seed`.
Skriptet skal kunne kjøres to ganger uten å krasje.

**Konsept:** seeding er *reproduserbarhet*. Hvem som helst på gruppa skal kunne
klone repoet, kjøre skjema + seed, og ha samme database. Det er samme tanke som
migreringer i en ORM: databasens tilstand skal kunne gjenskapes fra Git.

Husk testbrukeren `kari@example.com` - testene i 2.8 trenger den.

## 2.7 Se SQL-injeksjon med egne øyne

Lag en bevisst usikker variant i `skrap.js`:

```js
const slug = "' OR '1'='1";
const [rader] = await conn.query(`SELECT * FROM Hytte WHERE Slug = '${slug}'`);
console.log(rader.length);     // hvor mange rader fikk du?
```

Så den trygge varianten:

```js
const [rader2] = await conn.execute("SELECT * FROM Hytte WHERE Slug = ?", [slug]);
console.log(rader2.length);
```

Skriv ned forskjellen med dine egne ord - dette spørsmålet kommer på muntlig.
Testen `2.x SQL-injeksjon virker ikke` sjekker at API-et ditt bruker den trygge
varianten.

## 2.8 Transaksjonen: POST /api/bestillinger

Den viktigste oppgaven i hele repoet.

**Kontrakt - forespørsel:**

```json
{
  "epost": "kari@example.com",
  "linjer": [
    { "slug": "fjellhytta", "fraDato": "2027-02-01", "tilDato": "2027-02-04", "personer": 2 },
    { "slug": "skogstua",   "fraDato": "2027-03-10", "tilDato": "2027-03-12", "personer": 3 }
  ]
}
```

**Kontrakt - svar:** `201` + `{ "bestillingId": 7 }`.
`400` ved tom `linjer`, ugyldige datoer eller `personer < 1`.
`404` ved ukjent e-post eller ukjent slug.

**Krav:**
1. Alle setningene på samme tilkobling (`pool.getConnection()`).
2. `beginTransaction` → arbeid → `commit`, med `rollback` i `catch` og
   `release()` i `finally`.
3. `PrisPerNatt` hentes med en `SELECT` fra `Hytte` - aldri fra forespørselen.
   Testen sender med vilje `prisPerNatt: 1` og sjekker at du ignorerer den.
4. `personer` må være ≤ `Sengeplasser` for hytta → ellers 400.
5. Feiler linje 2, skal det ikke ligge igjen noen bestilling. Testen teller rader
   i databasen før og etter.

**Prøv dette etterpå**, det er selve poenget: kommenter ut `commit()` og kjør
kallet. Svaret blir 201, men `SELECT * FROM Bestilling` viser ingenting. Da har
du sett hva en transaksjon faktisk gjør.

<details>
<summary>Hint: rekkefølgen på stegene</summary>

1. valider kroppen (før du tar en tilkobling)
2. `getConnection`, `beginTransaction`
3. `SELECT BrukerId FROM Bruker WHERE Epost = ?` → tom: kast 404
4. `INSERT INTO Bestilling (BrukerId) VALUES (?)` → `res.insertId`
5. for hver linje: `SELECT HytteId, PrisPerNatt, Sengeplasser FROM Hytte WHERE Slug = ?`
   → tom: kast 404; så `INSERT INTO Bestillingslinje (...) VALUES (?, ?, ?, ?, ?, ?, ?)`
6. `commit`
</details>

<details>
<summary>Hvorfor ikke bare la MySQL ta feilen, siden fremmednøkkelen finnes?</summary>

Fremmednøkkelen *vil* stoppe en ugyldig `HytteId`, men du må oversette slug til
id uansett, og du vil svare 404 med en forståelig melding - ikke 500 med
«foreign key constraint fails». Begge mekanismene er riktige: databasen som
siste forsvarslinje, applikasjonen for et forståelig svar.
</details>

## 2.9 GET /api/bestillinger/:id og GET /api/bestillinger

**Krav:** `GET /api/bestillinger/:id` gir 200 med linjene nøstet:

```json
{
  "bestillingId": 7,
  "epost": "kari@example.com",
  "bestilt": "2026-12-10T09:00:00.000Z",
  "linjer": [
    { "linjeNr": 1, "slug": "fjellhytta", "navn": "Fjellhytta",
      "fraDato": "2027-02-01", "tilDato": "2027-02-04",
      "personer": 2, "prisPerNatt": 390 }
  ]
}
```

**Konsept - en-til-mange i REST:** her valgte vi «ett sammensatt JSON-objekt».
Alternativene (fra leksjon 7, del 7) er nøstede stier
(`/api/bestillinger/7/linjer`) eller spørreparametre. Skriv én setning i
rapporten om hvorfor du valgte som du gjorde.

Når alt er grønt: `npm run sjekk:2`.

---

## Bonusoppgaver (leksjon 8, oppgave 2 og 3)

Gjør dem på egne brancher, så hovedbranchen holdes ren:

```bash
git switch -c sequelize
```

### Sequelize (ORM)

`npm i sequelize` og definer modellen `Hytte`. Bytt ut datalaget, behold rutene.

**Konsepter å få med seg:** avbildningen klasse↔tabell, objekt↔rad; «kode først»
(migreringer) mot «database først» (introspeksjon); N+1-problemet; hvorfor
`sequelize.sync()` er praktisk men farlig i produksjon.

### MongoDB (dokumentdatabase)

`npm i mongoose`, lagre hver hytte som ett dokument med `fasiliteter` og
`koordinater` nøstet inni.

**Konsepter:** samling/dokument/felt mot tabell/rad/kolonne; `_id`; ingen faste
kolonner - hva vinner og taper du; hvordan ville du gjort bestilling + linjer
her (nøstet dokument eller to samlinger)? Og: hva skjer med transaksjonen?

### Skriv sammenligningen med én gang

Tre kolonner i rapporten: mysql2 (SQL selv), Sequelize (ORM), MongoDB
(dokument). Rader: hvor mye kode, hvor lett å se hva som skjer, typesikkerhet,
hvordan relasjoner håndteres, hva som skjer med skjemaendringer. Da har du svart
på oppgave 2 og 3 i leksjon 8 samtidig.
