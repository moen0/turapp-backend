# 00 - Konseptene

Les denne fila før du begynner, og kom tilbake til den når noe ikke stemmer.
Den forklarer *hvorfor*, ikke *hvordan*. Hver del slutter med spørsmål du bør
kunne svare på muntlig. Svarene ligger skjult - prøv selv først.

---

## 1. Kartet: tre lag og hvorfor de er delt

```
Nettleseren                    Webtjeneren                   Databasetjeneren
(klienten)                     (Express, port 3030)          (MySQL, port 3306)
┌──────────────┐  HTTP + JSON  ┌────────────────────┐  SQL   ┌──────────────┐
│ HTML, CSS, JS│ ────────────> │ ruter -> datalag   │ ─────> │ tabeller     │
│ fetch        │ <──────────── │ validering, regler │ <───── │ rader        │
└──────────────┘  statuskode   └────────────────────┘  rader └──────────────┘
```

Tre grunner til at det er delt slik:

1. **Tillit.** Alt i nettleseren kan brukeren endre. Derfor må validering,
   priser og tilgangskontroll ligge på tjeneren. Klienten er en *visning*, ikke
   en autoritet.
2. **Hemmeligheter.** Databasepassordet finnes bare på tjeneren. Hadde
   nettleseren snakket direkte med MySQL, måtte passordet vært sendt til hver
   besøkende.
3. **Flere klienter.** Samme API kan brukes av nettsida, en mobilapp og et
   annet system. Det er hele poenget med en *webtjeneste*.

> Tenk over: i turappen ligger i dag både brukere, favoritter og handlekurv i
> `localStorage`. Hvilke av disse tre er det faktisk greit å la ligge der, og
> hvilke må flyttes til tjeneren - og hvorfor?

---

## 2. HTTP: alt API-et ditt gjør, er å svare på forespørsler

En forespørsel er bare tekst med en fast form:

```http
POST /api/hytter HTTP/1.1          <- metode, sti, versjon
Host: localhost:3030               <- headere (metadata)
Content-Type: application/json
Content-Length: 83

{"slug":"ny-hytte","navn":"Ny"}    <- kroppen (body)
```

Og svaret:

```http
HTTP/1.1 201 Created               <- statuskode
Content-Type: application/json

{"slug":"ny-hytte","navn":"Ny"}
```

| Del | Hvem leser den | I Express |
|-----|----------------|-----------|
| Metode (`GET`, `POST`, ...) | ruteren | `app.get`, `app.post` |
| Sti (`/api/hytter/sjobua`) | ruteren | `req.params`, `req.path` |
| Spørrestreng (`?sted=Lofoten`) | ruta | `req.query` |
| Headere | middleware | `req.headers` |
| Kropp | `express.json()` | `req.body` |
| Statuskode | klienten | `res.status(201)` |

**Statuskoden er en del av svaret, ikke pynt.** Klienten tar beslutninger på
den. Tre familier:

| Serie | Betyr | Du bruker |
|-------|-------|-----------|
| 2xx | gikk bra | 200 OK, 201 Created, 204 No Content |
| 4xx | klienten gjorde feil | 400 Bad Request, 401 Unauthorized, 404 Not Found, 409 Conflict |
| 5xx | tjeneren gjorde feil | 500 Internal Server Error, 503 Service Unavailable |

<details>
<summary>Sjekk at du forstår: hvorfor er «200 OK» med <code>{"feil":"fant ikke hytta"}</code> en dårlig idé?</summary>

Fordi alt som leser svaret maskinelt - nettleserens cache, en mobilapp, et
overvåkingsverktøy, `res.ok` i `fetch` - konkluderer at det gikk bra. Da må
hver enkelt klient vite at *denne* tjeneren legger feil i kroppen. Statuskoden
er standarden alle forstår uten avtale.
</details>

<details>
<summary>Sjekk at du forstår: hva er forskjellen på 401 og 403?</summary>

401 Unauthorized: *du er ikke identifisert* - logg inn. 403 Forbidden: *vi vet
hvem du er, og du får ikke lov*. Navnene er historisk uheldige: 401 handler om
autentisering, 403 om autorisasjon.
</details>

---

## 3. REST: fire ideer

1. **Ressurs.** Noe du lagrer data om: en hytte, en bruker, en bestilling.
   Substantiv, i flertall i stien: `/api/hytter`.
2. **URI identifiserer, metoden handler.** `GET /api/hytter/sjobua` henter,
   `DELETE /api/hytter/sjobua` sletter. Aldri verb i stien:
   `/api/hentHytte?slug=sjobua` er ikke REST.
3. **Representasjon.** Hytta i databasen er rader og kolonner; det klienten får,
   er en *representasjon* av den, i JSON. De to trenger ikke se like ut - og i
   dette repoet gjør de ikke det (se `tilHytte()` i `src/services/hytteDb.js`).
4. **Tilstandsløshet.** Hver forespørsel inneholder alt tjeneren trenger.
   Tjeneren husker ingenting mellom to kall.

### Idempotens - verdt å forstå ordentlig

| Metode | Trygg (endrer ingenting) | Idempotent (samme resultat om du gjentar den) |
|--------|--------------------------|-----------------------------------------------|
| GET | ja | ja |
| PUT | nei | **ja** - samme objekt sendes, samme sluttilstand |
| DELETE | nei | **ja** - raden er borte, uansett hvor mange ganger |
| POST | nei | **nei** - to kall = to rader |
| PATCH | nei | avhenger (`SET pris = 500` ja, `SET pris = pris + 10` nei) |

Dette er grunnen til at nettlesere og mobilnett kan prøve en `GET` på nytt uten
å spørre, men ikke en `POST`. Og grunnen til at «dobbeltklikk på Gå til kasse»
er et reelt problem du må håndtere.

<details>
<summary>Sjekk at du forstår: DELETE to ganger - 404 andre gang. Bryter det med idempotens?</summary>

Nei. Idempotens handler om *tilstanden på tjeneren*, ikke om statuskoden. Etter
både ett og to kall er hytta borte. Svaret kan godt være 204 første gang og 404
andre gang.
</details>

<details>
<summary>Sjekk at du forstår: hvorfor er tilstandsløshet verdt noe i praksis?</summary>

Fordi hvilken som helst tjener kan svare på hvilken som helst forespørsel. Da
kan du sette opp ti kopier bak en lastbalanserer, starte en om, eller cache
svar - uten at noen mister «sesjonen» sin. Prisen er at klienten må sende mer
informasjon i hvert kall (f.eks. et token).
</details>

---

## 4. JSON er grensesnittet - ikke objektene dine

`JSON.stringify` gjør et JS-objekt til tekst, `JSON.parse` gjør tekst til et
objekt. Over HTTP sendes alltid tekst (eller byte). Konsekvenser du vil møte:

- `Date` finnes ikke i JSON. `new Date()` blir strengen `"2026-12-10T09:00:00.000Z"`.
  Datoer fra MySQL må du bestemme deg for hvordan du formaterer.
- `DECIMAL(8,2)` fra MySQL kommer som streng `"390.00"` hvis du ikke setter
  `decimalNumbers: true`. Da blir `prisPerNatt * netter` plutselig
  `"390.00390.00"` i klienten. (Dette er med vilje en test i `npm run sjekk:1`.)
- `undefined` forsvinner i `JSON.stringify`, `null` blir med.

---

## 5. Asynkront JavaScript - det du *må* ha i fingrene før etappe 2

JavaScript kjører i **én tråd**. Når koden din venter på databasen, kan den
ikke bare stoppe - da ville tjeneren sluttet å svare alle andre.

```js
const rader = databaseSpørring();   // hvis denne BLOKKERTE i 20 ms, kunne
                                     // tjeneren svart maks 50 brukere i sekundet
```

Derfor er alt I/O i Node asynkront: funksjonen sier «jeg begynner på dette, gi
meg beskjed når det er klart», og tråden gjør noe annet i mellomtiden.

### Promise: et løfte om en verdi senere

Et promise har tre tilstander: **pending** → **fulfilled** (med en verdi) eller
**rejected** (med en feil).

```js
// 1. Callbacks (gammelt, "callback hell")
hentHytte("sjobua", (feil, hytte) => { if (feil) ... else ... });

// 2. Promise med .then
hentHytte("sjobua").then((hytte) => ...).catch((feil) => ...);

// 3. async/await - samme sak, lesbar som vanlig kode
try {
  const hytte = await hentHytte("sjobua");
} catch (feil) { ... }
```

**`await` gjør tre ting:** pauser *denne* funksjonen, slipper tråden fri til å
gjøre annet arbeid, og kaster en feil hvis promiset avvises. Det er derfor
`try/catch` virker rundt `await`, men ikke rundt `.then`.

```js
async function demo() {
  console.log("1");
  const data = await noeSomTarTid();   // funksjonen pauser her
  console.log("3");                     // kjører senere
  return data;
}
demo();
console.log("2");                       // kjører FØR "3"
```

En `async`-funksjon returnerer alltid et promise. Glemmer du `await` foran et
kall, får du promiset i stedet for verdien - en av de vanligste feilene:

```js
const hytter = hentHytter();            // Promise { <pending> }
const hytter = await hentHytter();      // selve listen
```

<details>
<summary>Sjekk at du forstår: hva skriver dette ut, og hvorfor?</summary>

```js
async function f() { throw new Error("au"); }
try { f(); } catch (e) { console.log("fanget"); }
console.log("ferdig");
```

Det skriver «ferdig», og deretter en advarsel om *unhandled rejection*. Uten
`await` returnerer `f()` bare et avvist promise - feilen oppstår ikke *i*
try-blokka. Med `await f()` ville «fanget» blitt skrevet.
</details>

<details>
<summary>Sjekk at du forstår: hvorfor er funksjonene i <code>minnelager.js</code> async når de bare leser en array?</summary>

For at ruta skal kunne skrives likt i etappe 1 og 2. `await` på en verdi som
ikke er et promise er helt lovlig, så `await hentHytter()` virker begge steder.
Når du bytter importen til databaseversjonen, trenger ikke ruta å endres. Det
er lagdeling i praksis: laget over skal ikke kunne se hvor dataene kommer fra.
</details>

---

## 6. Express: en kjede av middleware

En middleware er en funksjon `(req, res, next)`. Express kaller dem i den
rekkefølgen du registrerte dem, helt til én av dem **svarer** (`res.json(...)`)
eller **gir seg** (`next()`).

```
forespørsel
   │
   ├─> logging          (kaller next)
   ├─> express.json()   (fyller req.body, kaller next)
   ├─> cors             (setter headere, kaller next)
   ├─> /api/hytter      (svarer -> kjeden stopper her)
   ├─> 404-fanger       (nås bare hvis ingen rute svarte)
   └─> feil-middleware  (nås bare via next(error))
```

Tre regler som forklarer nesten alle «men det virker ikke»:

1. **Rekkefølge er alt.** `express.json()` etter rutene = `req.body` er
   `undefined`. `cors` etter rutene = ingen CORS-headere.
2. **Glemt `next()` = hengt forespørsel.** Klienten venter til den gir opp.
3. **Fire parametre = feil-middleware.** `(error, req, res, next)`. Express
   finner den bare hvis den har fire parametre og ligger sist.

### Hvorfor `next(error)` og ikke `res.status(500)` i hver rute?

Fordi feilformatet skal defineres **ett** sted. Hvis hver rute finner opp sin
egen feilrespons, må klienten kjenne tjue varianter. Med én feil-middleware
sender hele API-et samme form: `{ kode, melding }`. Det er det leksjon 9 kaller
«å standardisere kommunikasjonen mellom klient og tjener».

> Merk: i Express 4 må du kalle `next(error)` selv i `async`-ruter. Kaster du en
> feil ut av en `async`-funksjon, fanger ikke Express 4 den - derfor
> `try { ... } catch (error) { next(error); }` i hver rute.

---

## 7. Lagdeling: hvorfor datalaget ikke får kjenne HTTP

```
routes/hytter.js     HTTP inn og ut. Statuskoder. Validering av inndata.
       │  kaller med vanlige JS-verdier
services/hytteDb.js  SQL. Oversetting rad <-> objekt. Ingen res, ingen status.
       │  mysql2
MySQL
```

Avtalen mellom lagene i dette repoet:

| Hendelse | Datalaget gjør | Ruta svarer |
|----------|----------------|-------------|
| fant raden | returnerer objektet | 200 |
| fant ikke raden | returnerer `null` | 404 |
| ugyldige inndata | blir aldri kalt | 400 |
| duplikat nøkkel | kaster feil (`ER_DUP_ENTRY`) | 409 |
| databasen nede | kaster feil | 500 / 503 |

Testen `npm run sjekk:2` kjører *de samme* kravene som `sjekk:1`. Klarer du å
bytte fra array til MySQL ved å endre én importlinje, har du bevist at
lagdelingen holder.

---

## 8. Databasen fra Node

### Driveren

`mysql2` er et klientbibliotek: det snakker MySQL-protokollen over TCP, sender
SQL-teksten og gir deg radene som JS-objekter. Det er samme rolle som JDBC har
i Java.

```js
const [rader, felter] = await pool.execute("SELECT * FROM Hytte WHERE Slug = ?", [slug]);
```

Returverdien er en array med to elementer: radene og metadata om kolonnene.
Derfor `const [rader] =` - destrukturering, ikke magi.

### Prepared statements og SQL-injeksjon

```js
// Farlig
const sql = `SELECT * FROM Bruker WHERE Epost = '${epost}'`;
```

Bruker skriver `' OR '1'='1` som e-post, og spørringen blir
`... WHERE Epost = '' OR '1'='1'` - alle rader. Verre varianter kan slette
tabeller eller lekke passord.

```js
// Trygt
await pool.execute("SELECT * FROM Bruker WHERE Epost = ?", [epost]);
```

Her sendes SQL-teksten og verdiene **separat** til databasen. Verdien blir
aldri tolket som SQL. Dette er ikke «escaping» - det er en annen mekanisme på
protokollnivå, og den er grunnen til at regelen er enkel: *aldri* lim brukerdata
inn i SQL-tekst.

> `pool.query()` og `pool.execute()` ser like ut. `execute` bruker ekte
> prepared statements og cacher dem. Bruk `execute`.

### Tilkoblingspool

Å koble opp mot MySQL koster tid (TCP + autentisering). En pool holder et sett
åpne tilkoblinger og låner dem ut:

```js
export const pool = mysql.createPool(config.db);   // én gang, på modulnivå
```

`connectionLimit: 10` betyr også *vern*: tjeneren kan ikke bruke opp alle
databasens tilkoblinger. Forespørsler utover det står i kø.

### Transaksjoner og ACID

En bestilling er flere skrivinger. Uten transaksjon lagres hver setning med én
gang (autocommit), og feiler linje to, ligger ordren igjen halvferdig.

```sql
START TRANSACTION;
  INSERT INTO Bestilling ...;
  INSERT INTO Bestillingslinje ...;   -- feiler denne, vil vi ha alt bort
COMMIT;                                -- eller ROLLBACK
```

| ACID | Betyr |
|------|-------|
| **A**tomicity | alt eller ingenting |
| **C**onsistency | reglene (fremmednøkler, CHECK) holder |
| **I**solation | andre ser ikke halvferdig arbeid |
| **D**urability | etter COMMIT består endringen, også om strømmen går |

**Det kritiske:** alle setningene må gå på **samme tilkobling**.
`pool.execute()` kan plukke ulike tilkoblinger per kall, og da er du ikke i
samme transaksjon lenger. Derfor `pool.getConnection()` → `beginTransaction` →
`commit`/`rollback` → `release()` i `finally`.

Mønsteret, med et annet eksempel enn bestillinger - overfør penger mellom to
kontoer:

```js
const conn = await pool.getConnection();
try {
  await conn.beginTransaction();
  await conn.execute("UPDATE Konto SET Saldo = Saldo - ? WHERE Id = ?", [beløp, fra]);
  await conn.execute("UPDATE Konto SET Saldo = Saldo + ? WHERE Id = ?", [beløp, til]);
  await conn.commit();
} catch (feil) {
  await conn.rollback();
  throw feil;            // la ruta bestemme statuskoden
} finally {
  conn.release();        // ALLTID tilbake til poolen
}
```

<details>
<summary>Sjekk at du forstår: hvorfor <code>throw</code> etter <code>rollback</code>?</summary>

Fordi datalaget ikke vet om dette skal bli 404, 409 eller 500 for klienten.
Å svelge feilen («bare logge den») gir det verste utfallet: klienten tror det
gikk bra, og ingenting er lagret.
</details>

<details>
<summary>Sjekk at du forstår: hva er galt med å ta prisen fra klientens kurv?</summary>

Kurven kommer fra nettleseren, og alt derfra kan endres - i utviklerverktøyet,
med curl, eller i en skrevet klient. Sender noen `prisPerNatt: 1`, er det det
du lagrer. Prisen skal hentes med `SELECT PrisPerNatt FROM Hytte` inne i
transaksjonen. Det samme gjelder rabatter, roller og «er admin».
</details>

---

## 9. Klient møter tjener: origin, CORS og fetch

### Origin og same-origin policy

**Origin = protokoll + vertsnavn + port.** `http://localhost:3000` og
`http://localhost:3030` er *forskjellige* origins (ulik port). Nettleseren
nekter som standard JavaScript på én origin å lese svar fra en annen. Det er
ikke tjeneren som blokkerer - det er nettleseren, for å beskytte brukeren.

```
Klient på :3000 ──GET :3030/api/hytter──> Express svarer 200 med dataene
                 <── nettleseren kaster svaret og logger en CORS-feil
```

Tjeneren må gi nettleseren lov, med en header:

```
Access-Control-Allow-Origin: http://localhost:3000
```

For «ikke-enkle» kall (f.eks. `Content-Type: application/json`, eller DELETE)
spør nettleseren først, med en **preflight**:

```
OPTIONS /api/hytter            <- nettleseren, automatisk
  Origin: http://localhost:3000
  Access-Control-Request-Method: POST
<- 204 + Access-Control-Allow-Methods: GET,POST,PUT,DELETE
POST /api/hytter               <- det egentlige kallet
```

**Nøkkelinnsikt:** REST Client, Postman og `curl` er ikke nettlesere og bryr
seg ikke om CORS. Virker kallet i REST Client men ikke i nettleseren, er det
nesten alltid CORS. Og omvendt: CORS er *ikke* sikkerhet for API-et ditt - det
beskytter brukerens nettleser, ikke databasen din.

### fetch kaster ikke ved 404 og 500

| Situasjon | Promiset | `res.ok` |
|-----------|----------|----------|
| 200, 201 | oppfylles | `true` |
| 400, 401, 404, 409 | **oppfylles** | `false` |
| 500 | **oppfylles** | `false` |
| tjeneren er nede, DNS-feil | avvises (`TypeError`) | - |
| `AbortController.abort()` | avvises (`AbortError`) | - |

Derfor dette mønsteret, ett sted i klienten:

```js
const res = await fetch(url, valg);
const data = await res.json();
if (!res.ok) throw new Error(data.melding);   // 4xx og 5xx hit
return data;
```

<details>
<summary>Sjekk at du forstår: hva skjer hvis du bare bruker try/catch rundt fetch?</summary>

404 og 500 havner i suksessgreina. Koden din prøver å tegne en liste av et
feilobjekt, og du får en rar feil langt unna årsaken - typisk
«hytter.map is not a function».
</details>

---

## 10. Sikkerhet - minimumet du må ha med deg nå

| Regel | Hvorfor |
|-------|---------|
| Valider alltid på tjeneren | Klientvalidering er brukervennlighet, ikke sikkerhet. `curl` hopper rett over den |
| Prepared statements overalt | SQL-injeksjon |
| Hemmeligheter i `.env`, aldri i Git | Repoer blir delt, skjermbilder havner i PDF-er |
| Send aldri passordfeltet til klienten | Det skal ikke engang være med i `SELECT`-lista |
| Priser, roller og totalsummer hentes fra databasen | Alt klienten sender er et forslag, ikke et faktum |
| Ikke legg detaljerte SQL-feil i svaret | Lekker tabellnavn og struktur. Logg på tjeneren, svar generisk |

---

## 11. Feilsøkingsstigen

Når noe ikke virker, gå denne rekkefølgen - den sparer timer:

1. **Hva sier statuskoden?** 404 = ruta eller raden finnes ikke. 400 = din
   validering sa nei. 500 = unntak i din kode (se terminalen). CORS-feil i
   konsollen = nettleseren, ikke tjeneren.
2. **Kommer forespørselen fram?** Loggmiddlewaren i `server.js` skriver
   `GET /api/hytter`. Står det ingenting, traff du aldri tjeneren (feil port,
   feil sti, tjeneren ikke startet).
3. **Hva sendte du egentlig?** `console.log(req.body)`. Er den `undefined`,
   mangler `express.json()` eller `Content-Type`-headeren.
4. **Virker SQL-en alene?** Kopier spørringen inn i Workbench med ekte verdier.
5. **Er det Node eller databasen?** `npm run oppsett` sier hvilket lag som svikter.
6. **Les feilmeldingen helt.** `ER_DUP_ENTRY`, `ECONNREFUSED`,
   `ER_ACCESS_DENIED_ERROR` og `ER_NO_SUCH_TABLE` sier presist hva som er galt.

---

## Videre lesing

- Leksjonsnotatene dine: `07 - Bygge REST API med Express`,
  `08 - Databaseprogrammering med JavaScript og TypeScript`,
  `09 - Fullstack med React, Express og MySQL`
- MDN: HTTP-statuskoder, Using the Fetch API, CORS
- `expressjs.com/en/guide/routing.html` og `.../using-middleware.html`
- `sidorares.github.io/node-mysql2/docs` (mysql2)
