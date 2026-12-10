-- ---------------------------------------------------------------------------
-- Skjema for turapp-databasen (etappe 2)
--
-- Kjør fila slik (CLI-en ligger ikke i PATH på denne maskinen):
--   /usr/local/mysql/bin/mysql -u turapp -p < sql/01-skjema.sql
-- eller åpne fila i MySQL Workbench og kjør den der (lynikonet).
--
-- Les gjennom kommentarene. Hver av dem peker på et konsept du bør kunne
-- forklare muntlig. Ikke bare kjør fila.
-- ---------------------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS turapp
  CHARACTER SET utf8mb4            -- æ, ø, å og emojier trenger 4 byte per tegn
  COLLATE utf8mb4_nb_0900_ai_ci;   -- norsk sortering: å kommer etter z
USE turapp;

-- Rekkefølgen betyr noe: barnetabeller slettes før foreldretabeller,
-- fordi fremmednøklene peker oppover.
DROP TABLE IF EXISTS Favoritt;
DROP TABLE IF EXISTS Bestillingslinje;
DROP TABLE IF EXISTS Bestilling;
DROP TABLE IF EXISTS Bruker;
DROP TABLE IF EXISTS Hytte;

-- ---------------------------------------------------------------------------
-- Hytte: tabellen REST-API-et i etappe 1 og 2 handler om
-- ---------------------------------------------------------------------------
CREATE TABLE Hytte (
  HytteId      INT AUTO_INCREMENT PRIMARY KEY,   -- teknisk nøkkel, databasen lager den
  Slug         VARCHAR(60)  NOT NULL UNIQUE,     -- nøkkelen klienten bruker i URL-en
  Navn         VARCHAR(100) NOT NULL,
  Sted         VARCHAR(100) NOT NULL,
  Beskrivelse  TEXT,
  Sengeplasser INT          NOT NULL,
  PrisPerNatt  DECIMAL(8,2) NOT NULL,            -- penger: aldri FLOAT, alltid DECIMAL
  HoydeMeter   INT,
  Lat          DECIMAL(9,6) NOT NULL,            -- 6 desimaler ~ 10 cm nøyaktighet
  Lng          DECIMAL(9,6) NOT NULL,
  Fasiliteter  JSON,                             -- ["Vedovn","Utedo"] - se spørsmålet under
  Slettet      BOOLEAN      NOT NULL DEFAULT FALSE,
  CONSTRAINT sjekk_sengeplasser CHECK (Sengeplasser > 0),
  CONSTRAINT sjekk_pris         CHECK (PrisPerNatt >= 0)
);

-- Spørsmål 1: hvorfor både HytteId og Slug? (Hint: hva skjer med URL-ene hvis
--   hytta bytter navn, og hva skjer med fremmednøklene?)
-- Spørsmål 2: Fasiliteter som JSON-kolonne bryter med første normalform.
--   Hva taper du? Når ville du heller laget tabellene Fasilitet og HytteFasilitet?
-- Spørsmål 3: Slettet-kolonnen gir "myk sletting". Hva er forskjellen på
--   DELETE FROM Hytte og UPDATE Hytte SET Slettet = TRUE, sett fra en bestilling
--   som allerede peker på hytta?

-- ---------------------------------------------------------------------------
-- Bruker: erstatter brukerlista som i dag ligger i localStorage i turappen
-- ---------------------------------------------------------------------------
CREATE TABLE Bruker (
  BrukerId    INT AUTO_INCREMENT PRIMARY KEY,
  Epost       VARCHAR(120) NOT NULL UNIQUE,
  Navn        VARCHAR(100) NOT NULL,
  PassordHash CHAR(64)     NOT NULL   -- SHA-256 er 64 heksadesimale tegn.
);                                     -- (I leksjon 10 bytter du til bcrypt.)

-- ---------------------------------------------------------------------------
-- Bestilling + Bestillingslinje: en-til-mange, og grunnen til at du
-- trenger en transaksjon i oppgave 2.8
-- ---------------------------------------------------------------------------
CREATE TABLE Bestilling (
  BestillingId INT AUTO_INCREMENT PRIMARY KEY,
  BrukerId     INT      NOT NULL,
  Bestilt      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bestilling_bruker
    FOREIGN KEY (BrukerId) REFERENCES Bruker(BrukerId)
);

CREATE TABLE Bestillingslinje (
  BestillingId INT          NOT NULL,
  LinjeNr      INT          NOT NULL,
  HytteId      INT          NOT NULL,
  FraDato      DATE         NOT NULL,
  TilDato      DATE         NOT NULL,
  Personer     INT          NOT NULL,
  PrisPerNatt  DECIMAL(8,2) NOT NULL,   -- kopi av prisen da bestillingen ble gjort
  PRIMARY KEY (BestillingId, LinjeNr),  -- sammensatt nøkkel: linje 1, 2, 3 ... per bestilling
  CONSTRAINT fk_linje_bestilling
    FOREIGN KEY (BestillingId) REFERENCES Bestilling(BestillingId)
    ON DELETE CASCADE,                  -- slettes bestillingen, ryker linjene med
  CONSTRAINT fk_linje_hytte
    FOREIGN KEY (HytteId) REFERENCES Hytte(HytteId),
  CONSTRAINT sjekk_datoer CHECK (TilDato > FraDato),
  CONSTRAINT sjekk_personer CHECK (Personer > 0)
);

-- Spørsmål 4: hvorfor lagres PrisPerNatt på linja, når prisen også står i Hytte?
-- Spørsmål 5: hva skjer hvis INSERT i Bestillingslinje feiler etter at
--   INSERT i Bestilling har gått gjennom, og du IKKE bruker transaksjon?

-- ---------------------------------------------------------------------------
-- Favoritt: bonus. Erstatter useFavoritter() + localStorage i turappen.
-- ---------------------------------------------------------------------------
CREATE TABLE Favoritt (
  BrukerId INT NOT NULL,
  HytteId  INT NOT NULL,
  PRIMARY KEY (BrukerId, HytteId),      -- samme favoritt kan ikke lagres to ganger
  FOREIGN KEY (BrukerId) REFERENCES Bruker(BrukerId) ON DELETE CASCADE,
  FOREIGN KEY (HytteId)  REFERENCES Hytte(HytteId)   ON DELETE CASCADE
);

-- Nyttige spørringer når du feilsøker:
--   SHOW TABLES;
--   DESCRIBE Hytte;
--   SELECT * FROM Hytte;
--   SELECT b.BestillingId, br.Epost, l.LinjeNr, h.Navn
--     FROM Bestilling b
--     JOIN Bruker br ON br.BrukerId = b.BrukerId
--     JOIN Bestillingslinje l ON l.BestillingId = b.BestillingId
--     JOIN Hytte h ON h.HytteId = l.HytteId;
