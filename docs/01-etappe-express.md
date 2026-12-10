# Etappe 0 og 1 - Express og REST (leksjon 7)

**Mål:** et REST API med fem CRUD-ruter mot én ressurs, uten database.
**Tid:** 3-5 timer.
**Dekker:** arbeidskrav 3, leksjon 7.

Når du er ferdig skal dette være grønt:

```bash
npm run dev        # i ett terminalvindu
npm run sjekk:1    # i et annet
```

---

## Etappe 0 - oppvarming

### 0.1 Sjekk verktøyene

```bash
npm install
npm run oppsett
```

`npm run oppsett` sier hva som mangler. På dette tidspunktet er det helt greit
at `.env` og databasen mangler - det kommer i etappe 2.

### 0.2 Start tjeneren

```bash
npm run dev
```

`--watch` gjør at Node starter tjeneren på nytt når du lagrer en fil. Åpne
<http://localhost:3030/api/status> i nettleseren. Du skal se JSON.

> Får du `EADDRINUSE`? Noe annet bruker port 3030. Finn det med
> `lsof -nP -iTCP:3030 -sTCP:LISTEN`, eller sett `PORT=3031` i `.env`.

### 0.3 Din første rute

Skriv en rute i `src/server.js` som svarer på `GET /api/hei` med en tekst.
Prøv begge disse og se forskjellen i nettleserens nettverksfane:

```js
res.send("Hei");                      // Content-Type: text/html
res.json({ melding: "Hei" });         // Content-Type: application/json
```

**Konsept:** en rute er alltid *HTTP-verb + sti + funksjon*. Funksjonen får
`req` (det som kom inn) og `res` (det du svarer med).

### 0.4 Se hva en forespørsel inneholder

Legg midlertidig inn i ruta:

```js
console.log(req.method, req.path, req.query, req.params, req.headers);
```

Kall `GET /api/hei?navn=Kristoffer` og se hva som havner hvor. **Dette er en
oppgave du ikke skal hoppe over** - resten av etappen handler om å plukke data
ut av riktig sted.

<details>
<summary>Hvorfor er <code>req.body</code> <code>undefined</code> her?</summary>

Fordi ingen har lest kroppen ennå. Express leser den ikke selv - det er
`express.json()` som gjør det, og den er ikke slått på før oppgave 1.0.
En GET-forespørsel har dessuten normalt ingen kropp.
</details>

---

## Etappe 1 - CRUD mot en JS-array

### Kontrakten

Alt ligger under `/api/hytter`. Dette er det testene krever:

| # | Metode og sti | Suksess | Feil |
|---|---------------|---------|------|
| 1.1 | `GET /api/hytter` | 200 + array | - |
| 1.2 | `GET /api/hytter/:slug` | 200 + objekt | 404 ukjent slug |
| 1.3 | `POST /api/hytter` | 201 + den nye hytta | 400 ugyldig, 409 duplikat slug |
| 1.4 | `PUT /api/hytter/:slug` | 200 + oppdatert hytte | 400 ufullstendig, 404 ukjent |
| 1.5 | `DELETE /api/hytter/:slug` | 204 uten kropp | 404 ukjent |
| 1.6 | `GET /api/hytter?sted=&maksPris=&side=&antall=` | 200 + filtrert array | 400 ugyldig tall |

Alle feilsvar har formen `{ "kode": "...", "melding": "..." }`. Bruk
`lagFeil(status, kode, melding)` fra `src/lib/feil.js`.

Hytteobjektet ser slik ut (samme form som i turappen):

```json
{
  "slug": "sjobua",
  "navn": "Sjøbua",
  "sted": "Lofoten",
  "beskrivelse": "...",
  "sengeplasser": 8,
  "prisPerNatt": 540,
  "hoydeMeter": 5,
  "fasiliteter": ["Brygge", "Robåt"],
  "koordinater": { "lat": 68.2341, "lng": 14.5636 }
}
```

### 1.0 Slå på JSON-parsing

Én linje i `src/server.js`. Test med en POST fra `test/hytter.http` og
`console.log(req.body)` før og etter.

**Konsept:** `express.json()` er middleware som leser kroppen, parser teksten
og legger resultatet på `req.body`. Den kjører for alle forespørsler, og må
derfor registreres *før* rutene.

### 1.1 GET /api/hytter

Skriv `hentHytter()` i `src/services/minnelager.js`, monter ruteren i
`server.js` og lag ruta i `src/routes/hytter.js`.

**Krav:** returner arrayen som JSON med status 200. `prisPerNatt` skal være
et *tall*, `fasiliteter` en *array*.

<details>
<summary>Hint hvis du står fast på monteringen</summary>

`app.use("/api/hytter", hytteRuter)` betyr at `ruter.get("/")` i rutefila
svarer på `/api/hytter`. Stiene i ruteren er *relative* til der den er montert.
</details>

### 1.2 GET /api/hytter/:slug

**Krav:** `:slug` er en ruteparameter, les den med `req.params.slug`. Finnes
hytta ikke, skal svaret være 404 med `{ kode, melding }` - ikke en tom 200.

**Konsept:** her ser du hvorfor datalaget returnerer `null` i stedet for å
svare selv. Datalaget vet ikke hva HTTP er; ruta oversetter `null` til 404.

### 1.3 POST /api/hytter

Dette er den største oppgaven i etappen, fordi validering hører hit.

**Krav:**
- Alle feltene over må være med, og ha riktig type. Mangler noe: 400.
- `sengeplasser` og `prisPerNatt` må være positive tall. Negative verdier: 400.
- `slug` som finnes fra før: 409.
- Suksess: status **201** og den nye hytta som JSON.
- Bonus: sett `Location`-headeren til `/api/hytter/<slug>`. Hvorfor er det
  nyttig for klienten?

**Konsept - hvorfor validere på tjeneren når skjemaet i turappen alt validerer?**
Fordi `curl` ikke bruker skjemaet ditt. Klientvalidering er brukervennlighet;
tjenervalidering er integritet.

<details>
<summary>Hint: hvordan organisere valideringen?</summary>

Lag en egen funksjon, f.eks. `validerHytte(kropp)`, som kaster via `krev(...)`
fra `src/lib/feil.js` og returnerer et rent objekt med bare de feltene du
godtar. Da slipper du at klienten kan sende inn ekstra felt som `{ "admin": true }`.
Det prinsippet heter *allowlisting*, og er verdt å nevne i rapporten.
</details>

### 1.4 PUT /api/hytter/:slug

**Krav:** PUT *erstatter* hele hytta. Kommer det en ufullstendig kropp: 400.
Ukjent slug: 404. Suksess: 200 med det oppdaterte objektet.

**Konsept:** PUT er idempotent (del 3 i `docs/00`). Send samme PUT fem ganger
og resultatet skal være identisk. Vil du støtte delvis oppdatering, er det
`PATCH` - legg det gjerne til som bonus, og legg merke til at valideringen må
være en annen.

### 1.5 DELETE /api/hytter/:slug

**Krav:** 204 uten kropp ved suksess, 404 hvis den ikke fantes.

<details>
<summary>Hvorfor 204 og ikke 200 med <code>{ "slettet": true }</code>?</summary>

Fordi det ikke finnes noen representasjon å returnere - ressursen er borte.
204 betyr nettopp «det gikk bra, og det er ingen kropp». Begge er lovlige, men
204 er den vanlige konvensjonen, og testen krever den.
</details>

### 1.6 Spørreparametre

**Krav:**
- `?sted=Lofoten` - filtrer på sted
- `?maksPris=350` - bare hytter til og med den prisen
- `?side=2&antall=2` - paginering, side 1 er den første
- `?antall=abc` - 400, ikke krasj

**Konsept:** spørreparametre lager ikke nye ressurser. `/api/hytter?sted=Lofoten`
er *samme* ressurssamling, filtrert - derfor ikke `/api/lofoten-hytter`. Alt
fra `req.query` er **tekst**: `"2" + 1` er `"21"`. Konverter og valider.

Sjekk med `npm run sjekk:1b`.

### 1.7 Hva skjer ved ukjent sti?

Prøv `GET /api/finnes-ikke`. Express svarer med en HTML-side. Skriv en
middleware til slutt (men før feil-middlewaren) som svarer 404 som JSON.

**Konsept:** rekkefølge. Legger du den øverst, fanger den *alt*.

### 1.8 Commit underveis

```bash
git add -A
git commit -m "Etappe 1: GET /api/hytter med liste og enkeltoppslag"
```

Én commit per oppgave gir deg en logg du kan vise i rapporten, og en vei
tilbake når du ødelegger noe.

---

## Når etappe 1 er grønn

1. Kjør `npm run sjekk:1` og `npm run sjekk:1b` - alt grønt.
2. Gå gjennom `test/hytter.http` manuelt og se på statuskodene. Ta skjermbilder
   til PDF-en nå, mens alt er friskt.
3. Svar for deg selv, høyt: hvorfor 201 og ikke 200 på POST? Hvorfor er PUT
   idempotent men POST ikke? Hvor ligger valideringen, og hvorfor der?
4. Start tjeneren på nytt og hent hyttene igjen. Testhytta du la inn er borte.
   Det er motivasjonen for etappe 2.
