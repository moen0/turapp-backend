import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import mysql from "mysql2/promise";
import { config } from "../src/config/config.js";

const hytter = JSON.parse(
    await readFile(new URL("../data/hytter.json", import.meta.url), "utf8"),
);

const connection = await mysql.createConnection(config.dbEnkel);

try {
    for (const hytte of hytter) {
        await connection.execute(
            `INSERT INTO Hytte
        (Slug, Navn, Sted, Beskrivelse, Sengeplasser, PrisPerNatt,
         HoydeMeter, Fasiliteter, Lat, Lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         Navn = VALUES(Navn), Sted = VALUES(Sted),
         Beskrivelse = VALUES(Beskrivelse), Sengeplasser = VALUES(Sengeplasser),
         PrisPerNatt = VALUES(PrisPerNatt), HoydeMeter = VALUES(HoydeMeter),
         Fasiliteter = VALUES(Fasiliteter), Lat = VALUES(Lat), Lng = VALUES(Lng)`,
            [
                hytte.slug,
                hytte.navn,
                hytte.sted,
                hytte.beskrivelse ?? "",
                hytte.sengeplasser,
                hytte.prisPerNatt,
                hytte.hoydeMeter ?? null,
                JSON.stringify(hytte.fasiliteter ?? []),
                hytte.koordinater.lat,
                hytte.koordinater.lng,
            ],
        );
    }

    const hash = createHash("sha256").update("hemmelig").digest("hex");
    await connection.execute(
        `INSERT INTO Bruker (Epost, Navn, PassordHash)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE Navn = VALUES(Navn), PassordHash = VALUES(PassordHash)`,
        ["kari@example.com", "Kari Nordmann", hash],
    );

    console.log(`Seedet ${hytter.length} hytter og testbrukeren.`);
} finally {
    await connection.end();
}
