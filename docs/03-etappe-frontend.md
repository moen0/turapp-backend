# Etappe 3 - Klient og tjener sammen (leksjon 9)

**Mål:** en klient som henter og skriver data gjennom API-et, og en tjener som
tåler at klienten gjør feil.
**Tid:** 4-7 timer, pluss koblingen til turappen.
**Dekker:** arbeidskrav 3, leksjon 9.

Når du er ferdig skal dette være grønt:

```bash
npm run sjekk:3
```

Rekkefølgen er med vilje: først en naken HTML-klient i dette repoet, så den
ekte Next-turappen. Grunnen er at React skjuler halvparten av det som skjer.
Når du har skrevet `fetch` + `res.ok` + feilhåndtering selv én gang, vet du
nøyaktig hva `useEffect` og `lib/api.ts` gjør for deg etterpå.

---

## 3.1 Hent hyttene med fetch

Skriv `hentOgVisHytter()` i `public/klient.js`. DOM-tegningen er gitt - du skal
skrive HTTP-delen.

**Krav:**
- vis «Laster...» mens kallet går
- sjekk `res.ok` før du bruker dataene
- 4xx/5xx → vis `melding` fra tjeneren
- nettverksfeil → en annen, tydelig melding

**Konsept:** `fetch` avvises **bare** ved nettverksfeil og avbrudd. 404 og 500
er «vellykkede» HTTP-kall med en feilkode i seg. Se tabellen i `docs/00`, del 9.

Prøv begge feiltypene bevisst:

1. Bytt stien til `/api/hytterrr` → du får 404, og `res.ok` er `false`.
2. Stopp tjeneren (Ctrl-C) og klikk «Hent hytter» → promiset avvises, og
   `catch` slår inn. Se feilen i konsollen.

<details>
<summary>Hvorfor skal de to tilfellene gi ulik melding til brukeren?</summary>

«Fant ikke hyttene (404)» betyr at noe er galt med forespørselen eller dataene -
brukeren kan ikke gjøre noe. «Får ikke kontakt med tjeneren» betyr at det kan
hjelpe å prøve igjen. Ulik årsak, ulik handling.
</details>

## 3.2 Server klienten fra Express

Slå på `express.static` i `src/server.js` (TODO 3.2), og åpne
<http://localhost:3030>.

**Konsept:** nå ligger klient og API på **samme origin**. Derfor virker fetch
uten noe CORS-oppsett i det hele tatt. Legg merke til det - det er neste oppgave
som viser hvorfor.

## 3.3 Standardisert feilhåndtering i klienten

Trekk HTTP-koden ut av `hentOgVisHytter` og inn i én funksjon:

```js
async function sendForespørsel(sti, valg = {}) {
  const res = await fetch(API + sti, {
    ...valg,
    headers: { "Content-Type": "application/json", ...(valg.headers ?? {}) },
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.melding ?? `HTTP ${res.status}`);
  return data;
}
```

**Konsept:** dette er `lib/api.js` fra nettbutikken, i miniatyr. Én adresse,
én feilhåndtering, små funksjoner utenpå. Uten det ender `if (!res.ok)` opp
spredt i tjue komponenter.

## 3.4 CORS - se feilen før du fikser den

1. Sett `const API = "http://localhost:3030"` i `public/klient.js`.
2. Start en **annen** webtjener på klientfilene, på en annen port:
   ```bash
   npx --yes serve public --listen 3000
   # eller: python3 -m http.server 3000 --directory public
   ```
3. Åpne <http://localhost:3000> og klikk «Hent hytter». Åpne konsollen.

Du får en CORS-feil. Les den - den sier presist hvilken header som mangler.
Legg merke til at kallet fra `test/hytter.http` fortsatt virker fint.

**Konsept:** det er **nettleseren** som blokkerer, ikke tjeneren. Tjeneren
svarte 200 med dataene; nettleseren nektet JavaScript-et å lese svaret, fordi
`http://localhost:3000` og `http://localhost:3030` er ulike origins. REST Client
og curl er ikke nettlesere og har ingen slik regel.

Fiks det (TODO 3.4):

```js
app.use(cors({ origin: config.klientOrigin }));   // FØR rutene
```

Se så i nettverksfanen: for POST-kall kommer det en `OPTIONS`-forespørsel først.
Det er **preflighten**. Hvilken header i svaret er det nettleseren leter etter?

<details>
<summary>Hvorfor ikke bare <code>origin: "*"</code> og være ferdig?</summary>

Det virker, og er greit for et åpent, offentlig API. Men med `*` kan enhver
nettside kjøre kall mot API-et ditt med brukerens nettleser, og `*` er heller
ikke lovlig sammen med legitimasjon (cookies/`credentials: "include"`). I
produksjon oppgir du din egen origin.
</details>

<details>
<summary>Er CORS sikkerhet for API-et mitt?</summary>

Nei. Det beskytter *brukeren* mot at en annen nettside misbruker nettleseren
hans. API-et ditt må beskyttes med validering, autentisering og autorisasjon -
curl bryr seg ikke om CORS.
</details>

## 3.5 Skriv data: lagre bestillingen

Skriv `lagreBestilling()` i `public/klient.js`. Den skal POSTe kurven til
`/api/bestillinger` (kontrakten står i `docs/02`, oppgave 2.8).

**Krav:** 201 → vis `bestillingId` og tøm kurven. 400/404 → vis meldingen og
*behold* kurven.

**Konsept:** her ser du hvorfor tjeneren må hente prisen selv. Åpne
utviklerverktøyet, endre kurven i minnet, send på nytt - og se at prisen i
databasen likevel er den riktige.

**Konsept 2 - effekt eller hendelse:** hyttene hentes fordi *siden vises*.
Bestillingen lagres fordi *brukeren klikket*. Det er nøyaktig skillet mellom
`useEffect` og en event-funksjon i React.

## 3.6 Gjør tjeneren robust

Nå snur vi oppmerksomheten mot tjeneren. Gå gjennom listen og håndter hvert
tilfelle bevisst. Skriv ned statuskoden du valgte - tabellen hører i rapporten.

| Spesialtilfelle | Hva skal skje? |
|-----------------|----------------|
| Ugyldig JSON i kroppen (`{ "slug": }`) | `express.json()` kaster. Hvilken status får klienten? Blir formatet ditt `{ kode, melding }`? |
| `Content-Type` mangler på POST | `req.body` blir tom - 400 med en forståelig melding |
| Tom kurv | 400 |
| `personer` større enn `sengeplasser` | 400 |
| `tilDato` før `fraDato` | 400 (du har også en CHECK i databasen - begge er riktige) |
| Ukjent e-post | 404 |
| Dobbeltklikk på «Lagre bestilling» | To bestillinger. Hva kan du gjøre på klienten? Og på tjeneren? |
| MySQL stoppet | Prøv faktisk: stopp MySQL og kall API-et. Får klienten 500, eller henger den? |
| Ukjent sti | 404 som JSON (oppgave 1.7) |

**Konsept:** en robust tjener antar at *alt* fra klienten kan være feil, mangle
eller være ondsinnet - og svarer med en statuskode klienten kan handle på.

`npm run sjekk:3` sjekker at feilformatet er likt overalt.

## 3.7 Koble den ekte turappen

Nå er API-et ferdig, og turappen (`~/Desktop/Projects/Java/Arbeidkrav-2-APP2000`)
skal bruke det i stedet for `hytter.json` og `localStorage`.

1. **API-lag:** lag `app/lib/api.ts` med samme mønster som i 3.3, men med
   `process.env.NEXT_PUBLIC_API_URL` som adresse. Legg
   `NEXT_PUBLIC_API_URL=http://localhost:3030/api` i `.env.local`.
2. **CORS:** Next kjører på port 3000, så `config.klientOrigin` passer alt.
3. **Hyttelista:** bytt importen av `hytter` i hytteoversikten til et kall mot
   API-et. Gjør det på klientsiden med `useEffect` + `AbortController` først -
   det er mønsteret leksjonen vurderer. Rydd opp i effekten:
   ```jsx
   useEffect(() => {
     const controller = new AbortController();
     (async () => {
       try { setHytter(await hentHytter(controller.signal)); }
       catch (feil) { if (feil.name !== "AbortError") setFeilmelding(feil.message); }
     })();
     return () => controller.abort();
   }, []);
   ```
   **Konsept:** effekten kan ikke selv være `async` (React forventer at den
   returnerer en opprydningsfunksjon, ikke et promise). `[]` betyr «bare ved
   første visning». I StrictMode kjører den to ganger i utvikling - det er
   forventet, og opprydningen er grunnen til at det ikke gir to kall i
   produksjon.
4. **Bestilling:** «Gå til kasse» kaller `lagreBestilling(...)`. Tøm kurven
   først når svaret er 201.
5. **Innlogging:** `POST /api/innlogging` mot `Bruker`-tabellen. E-post og
   passordhash i **kroppen**, aldri i URL-en. 200 med brukeren uten passordfelt,
   401 ved feil. Behold `localStorage` for «husk hvem som er innlogget» - det er
   *sesjonstilstand i klienten*, og helt i tråd med at API-et er tilstandsløst.
6. **Nevn i rapporten** at Next også kunne løst tjenerdelen med route handlers,
   og hvorfor dere valgte en egen Express-tjener likevel.

<details>
<summary>Server- eller klientkomponent for hyttelista?</summary>

Begge er riktige. Server: `const hytter = await hentHytter()` rett i
komponenten - raskere første visning, ingen laste-tilstand, bedre for søkemotorer.
Klient: `useEffect` - nødvendig når dataene endrer seg etter brukerhandling
(filtrering, paginering). Velg én, og kunne forklare forskjellen. Leksjon 9 går
gjennom klientvarianten, så gjør den minst én gang.
</details>

---

## Når etappe 3 er grønn

Du har da dekket alle tre arbeidskravoppgavene. Siste runde:

1. `npm run sjekk` kjører alt. Ta et skjermbilde.
2. Sjekk at `.env` **ikke** er i `git status`.
3. Gå gjennom leveransesjekklista i `README.md`.
4. Øv på de muntlige spørsmålene i `docs/ordliste.md`. Gruppa må kunne forklare
   koden - det er kravet for godkjenning.
