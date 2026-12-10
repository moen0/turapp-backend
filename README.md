# turapp-backend

Øvingsrepo for **arbeidskrav 3 i APP2000** (leksjon 7, 8 og 9): et REST API med
Express og MySQL for turappen, bygget i tre etapper.

Repoet er laget for å **læres**, ikke for å kopieres. Her ligger skjelett,
forklaringer og tester - men ingen fasit. Koden skriver du.

```
docs/      forklaringene: konsepter først, så en oppgaveløype per etappe
src/       koden du skal skrive (alt med TODO)
sql/       skjema og seeding
test/      selvtester (npm run sjekk) + .http-filer for manuell testing
public/    enkel testklient til etappe 3
data/      hyttedata, kilden til seedingen
```

---

## Kom i gang

```bash
cd ~/Desktop/Projects/Java/turapp-backend
npm install
npm run oppsett        # sier hva som mangler
npm run dev            # starter tjeneren på http://localhost:3030
```

Åpne <http://localhost:3030/api/status>. Får du JSON, er alt klart.

**Les `docs/00-konsepter.md` før du begynner å kode.** Den er grunnlaget for
alt det andre, og den tar en halvtime.

### Verktøy du bør ha i VS Code
- **REST Client** (Huachao Mao) - kjører `.http`-filene direkte i editoren
- MySQL Workbench (ligger alt i `/Applications`) eller CLI-en på
  `/usr/local/mysql/bin/mysql`

---

## Læringsløypa

| Etappe | Leksjon | Du bygger | Dokument | Sjekk |
|--------|---------|-----------|----------|-------|
| 0 | - | Oppvarming: første rute, `req` og `res` | [docs/01](docs/01-etappe-express.md) | `npm run oppsett` |
| 1 | 7 | CRUD-API mot en JS-array. Statuskoder, validering, spørreparametre | [docs/01](docs/01-etappe-express.md) | `npm run sjekk:1` og `sjekk:1b` |
| 2 | 8 | Samme API mot MySQL. Pool, prepared statements, transaksjon | [docs/02](docs/02-etappe-mysql.md) | `npm run sjekk:2` |
| 3 | 9 | Klient med `fetch`, CORS, robust tjener, kobling til turappen | [docs/03](docs/03-etappe-frontend.md) | `npm run sjekk:3` |

Hver etappe bygger på den forrige. Ikke hopp.

### Slik jobber du i hver etappe

1. Les konseptdelen det vises til, og svar på spørsmålene i `<details>` **før**
   du åpner svaret.
2. Finn neste `TODO` i `src/`. De er nummererte etter oppgavene i `docs/`.
3. Test manuelt i `test/hytter.http` - se på statuskoden, ikke bare kroppen.
4. Kjør `npm run sjekk:N` til alt er grønt.
5. Commit med en melding som sier hva du lærte, ikke bare hva du gjorde.

Testene er **spesifikasjonen**. Leser du dem, vet du presis hvilken statuskode
og hvilken form svaret skal ha. De samme CRUD-testene brukes i etappe 1 og 2 -
det er beviset på at lagdelingen din holder.

---

## Kommandoer

| Kommando | Hva den gjør |
|----------|--------------|
| `npm run dev` | Starter tjeneren, restarter ved lagring (`--watch`) |
| `npm start` | Starter tjeneren uten watch |
| `npm run oppsett` | Diagnose: Node, pakker, `.env`, MySQL, tabeller, tjener |
| `npm run seed` | Fyller databasen fra `data/hytter.json` (etappe 2) |
| `npm run sjekk:1` | Etappe 1: CRUD-kravene |
| `npm run sjekk:1b` | Etappe 1 bonus: spørreparametre |
| `npm run sjekk:2` | Etappe 2: MySQL + transaksjon (krever `.env` og seed) |
| `npm run sjekk:3` | Etappe 3: statiske filer, CORS, feilformat |
| `npm run sjekk` | Alt. Rødt er normalt til du har kommet dit |

Testene krever at tjeneren kjører i et annet terminalvindu.

---

## Hvis du står fast

1. Kjør `npm run oppsett`.
2. Gå feilsøkingsstigen i `docs/00-konsepter.md`, del 11.
3. Les feilmeldingen helt. `ER_DUP_ENTRY`, `ECONNREFUSED`,
   `ER_ACCESS_DENIED_ERROR` og `ER_NO_SUCH_TABLE` sier presist hva som er galt.
4. Testen sier hva som var ventet og hva den fikk - det er ofte nok.
5. Spør om **hint**, ikke om kode. `CLAUDE.md` ber KI-assistenter i dette repoet
   om å gi hint på laveste nivå som løser blokkeringen, og om ikke å løse
   TODO-ene. Vil du ha fasit, be om den i en egen branch (`fasit/etappeN`), så
   `main` fortsatt er ditt eget arbeid.

---

## Arbeidskrav 3: leveransesjekkliste

Leveres som **én PDF** med studentnummer og fullt navn på alle som har bidratt,
og presenteres muntlig. Hele gruppa må kunne forklare koden.

- [ ] Forside med studentnummer og navn
- [ ] **Leksjon 7:** de fem rutene, med skjermbilder fra REST Client der
      statuskoden er synlig (200, 201, 204, 400, 404, 409)
- [ ] **Leksjon 7:** forklaring av rutemønsteret og valget av statuskoder
- [ ] **Leksjon 7, oppgave 1:** et kall mot et åpent REST API + svaret
      (f.eks. `api.open-meteo.com/v1/forecast?latitude=61.64&longitude=8.31`,
      ingen nøkkel. Bruker du `api.met.no`, må du sende en identifiserende
      `User-Agent` - bruk et generisk prosjektnavn, ikke private e-poster)
- [ ] **Leksjon 8:** `sql/01-skjema.sql` med begrunnelse for datamodellen
- [ ] **Leksjon 8:** datalaget med prepared statements + forklaring av
      SQL-injeksjon (bruk eksempelet fra oppgave 2.7)
- [ ] **Leksjon 8:** transaksjonskoden, og hva som skjer ved `rollback`
- [ ] **Leksjon 8, oppgave 2-3:** utsnitt fra Sequelize- og MongoDB-branchene +
      sammenligningstabell
- [ ] **Leksjon 9:** skjermbilder av turappen som henter hytter fra databasen og
      lagrer en bestilling
- [ ] **Leksjon 9:** tabellen over spesialtilfeller → statuskode, og det
      standardiserte feilformatet
- [ ] Hvem gjorde hva, og hvordan KI ble brukt
- [ ] `.env` er **ikke** i repoet (`git status` skal ikke vise den)
- [ ] Frist og presentasjonstid sjekket i Canvas

---

## Sammenheng med de andre repoene

| Repo | Rolle |
|------|-------|
| `turapp-backend` (dette) | Tjeneren: REST API + MySQL. Her lærer du konseptene |
| `Arbeidkrav-2-APP2000` | Next-klienten til turappen. Kobles til API-et i etappe 3 |

Hyttedataene i `data/hytter.json` er de samme som i turappen, utvidet til sju
hytter så filtrering og paginering blir meningsfylt.

## Kilder
- Leksjonsnotatene for leksjon 7, 8 og 9 (Obsidian: `Uni/26 27/APP2000`)
- `docs/00-konsepter.md` har lenker videre til MDN, Express og mysql2
