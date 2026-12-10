# Ordliste og muntlige spørsmål

Første del er oppslag. Andre del er spørsmålene jeg ville stilt hvis jeg var
faglærer - gå gjennom dem høyt før presentasjonen.

## Ordliste

| Begrep | Kort forklaring |
|--------|-----------------|
| API | Grenseflaten mellom to systemer |
| Webtjeneste | Funksjoner som kan kalles over HTTP, på tvers av språk og plattform |
| REST | Tilstandsløs stil: HTTP-verb + URI mot ressurser, data som JSON |
| Ressurs / URI | Det du lagrer data om / den unike adressen til én slik |
| CRUD | Create, Read, Update, Delete → POST, GET, PUT/PATCH, DELETE |
| Idempotent | Gjentatt kall gir samme sluttilstand (GET, PUT, DELETE) |
| Trygg (safe) | Endrer ingenting (GET, HEAD, OPTIONS) |
| Tilstandsløs | Hver forespørsel er komplett; tjeneren husker ingenting mellom kall |
| Middleware | Funksjon `(req, res, next)` i kjeden Express kjører per forespørsel |
| Feil-middleware | Middleware med fire parametre; samler all feilrespons ett sted |
| Ruteparameter | `/:slug` → `req.params.slug` |
| Spørreparameter | `?sted=Lofoten` → `req.query.sted`, alltid tekst |
| Datalag | Funksjonene som snakker med databasen; kjenner ikke HTTP |
| Driver | Klientbibliotek for databasen (`mysql2`); tilsvarer JDBC i Java |
| Prepared statement | SQL med `?`; verdiene sendes separat og tolkes aldri som SQL |
| SQL-injeksjon | Angrep der brukerdata limt inn i SQL-teksten endrer spørringen |
| Tilkoblingspool | Gjenbrukbare tilkoblinger med `connectionLimit` |
| ResultSetHeader | Resultatet av INSERT/UPDATE/DELETE: `affectedRows`, `insertId` |
| Transaksjon | `beginTransaction` → `commit` / `rollback`; alt eller ingenting |
| ACID | Atomicity, Consistency, Isolation, Durability |
| Myk sletting | `Slettet = TRUE` i stedet for `DELETE`; bevarer historikk og referanser |
| ORM / ODM | Avbildning objekt↔tabell (Sequelize) / objekt↔dokument (Mongoose) |
| N+1 | ORM-en kjører én ekstra spørring per rad i stedet for én samlet |
| Origin | Protokoll + vertsnavn + port |
| CORS | Tjeneren gir nettleseren lov til å lese svar på tvers av origins |
| Preflight | `OPTIONS`-kallet nettleseren sender før det egentlige kallet |
| `res.ok` | `true` for 200-299; `fetch` kaster ikke ved 4xx/5xx |
| AbortController | Avbryter et pågående fetch-kall; brukes i opprydding i `useEffect` |
| SPA | Siden lastes én gang, innholdet byttes dynamisk |
| Monorepo | Frontend og backend i samme repo |
| `.env` | Hemmeligheter og miljøavhengige verdier, utenfor Git |

## Spørsmål du bør kunne svare på

### Om REST og HTTP
1. Hva gjør et API «RESTful»? Nevn tre prinsipper.
2. Hvorfor `GET /api/hytter/sjobua` og ikke `GET /api/hentHytte?slug=sjobua`?
3. Hvilken statuskode gir du på POST som lykkes, og hvorfor ikke 200?
4. Hva er forskjellen på 400, 404 og 409 - gi et eksempel på hver fra ditt API.
5. Hvorfor er PUT idempotent og POST ikke? Hva betyr det i praksis for en
   «Gå til kasse»-knapp?
6. Hva betyr tilstandsløs, og hvor i løsningen din ligger sesjonstilstanden?
7. Når bruker du spørreparametre, og når lager du en ny ressurssti?

### Om Express
8. Hva er middleware, og hvorfor betyr rekkefølgen noe?
9. Hva skjer hvis du glemmer `express.json()`? Og hvis du glemmer `next()`?
10. Hvorfor `next(error)` i rutene i stedet for å svare med 500 der og da?
11. Hvor ligger valideringen din, og hvorfor ikke i datalaget?

### Om databasen
12. Hva er et prepared statement, og hvordan stopper det SQL-injeksjon?
    (Vis gjerne eksempelet fra oppgave 2.7.)
13. Hvorfor en pool i stedet for én tilkobling per forespørsel?
14. Hva er en transaksjon? Vis hvor i koden din `commit` og `rollback` ligger.
15. Hvorfor må alle setningene i en transaksjon gå på samme tilkobling?
16. Hva betyr hver bokstav i ACID, med et eksempel fra bestillingen din?
17. Hvorfor lagrer du prisen på bestillingslinja når den også står i `Hytte`?
18. Hvorfor henter du prisen fra databasen og ikke fra forespørselen?
19. Hard eller myk sletting av en hytte - hva valgte du, og hva er konsekvensen
    for en bestilling som peker på den?
20. Hvordan oversettes en tabellrad til JSON-objektet klienten får? Hvorfor er
    de ikke like?

### Om klient og tjener
21. Hva er en origin, og hvorfor er `:3000` og `:3030` ulike?
22. Hva er CORS, hvem blokkerer, og hvorfor virker kallet i REST Client likevel?
23. Hva er en preflight, og når sender nettleseren en?
24. Hvorfor kaster ikke `fetch` ved 404? Hvordan håndterer du det?
25. Når bruker du `useEffect`, og når en event-funksjon?
26. Hvorfor kan ikke effekten selv være `async`?
27. Hva gjør `AbortController` for deg, og hvorfor i opprydningsfunksjonen?

### Om helheten
28. Tegn de tre lagene og følg `GET /api/hytter` gjennom alle stegene.
29. Hvorfor kan ikke nettleseren snakke rett med MySQL?
30. Hva måtte du endre i rutene da du byttet fra array til MySQL - og hvorfor
    så lite?
31. Hvilke deler av turappens `localStorage` flyttet du til databasen, og hvilke
    beholdt du i nettleseren? Begrunn.
32. Hva ville du gjort annerledes med mer tid? (Hashing med bcrypt, JWT,
    paginering overalt, testing, Docker - velg noe du faktisk forstår.)
