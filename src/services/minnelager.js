import { readFile } from "node:fs/promises";

const fil = new URL("../../data/hytter.json", import.meta.url);
const hytter = structuredClone(JSON.parse(await readFile(fil, "utf8")));

export async function hentHytter(filter = {}) {
  let resultat = [...hytter];

  if (filter.sted) {
    resultat = resultat.filter((hytte) =>
        hytte.sted.toLowerCase().includes(filter.sted.toLowerCase()),
    );
  }

  if (filter.maksPris !== undefined) {
    if (!Number.isFinite(Number(filter.maksPris))) {
      const error = new Error("maksPris må være et tall.");
      error.status = 400;
      error.kode = "UGYLDIG_FILTER";
      throw error;
    }
    resultat = resultat.filter(
        (hytte) => hytte.prisPerNatt <= Number(filter.maksPris),
    );
  }

  if (filter.side !== undefined || filter.antall !== undefined) {
    if ((filter.side !== undefined && !/^\d+$/.test(filter.side)) ||
        (filter.antall !== undefined && !/^\d+$/.test(filter.antall))) {
      const error = new Error("side og antall må være positive heltall.");
      error.status = 400;
      error.kode = "UGYLDIG_FILTER";
      throw error;
    }
    const side = Math.max(1, Number(filter.side ?? 1));
    const antall = Math.max(1, Number(filter.antall ?? 10));
    const start = (side - 1) * antall;
    resultat = resultat.slice(start, start + antall);
  }

  return resultat;
}

export async function hentHytte(slug) {
  return hytter.find((hytte) => hytte.slug === slug) ?? null;
}

export async function settInnHytte(hytte) {
  if (hytter.some((eksisterende) => eksisterende.slug === hytte.slug)) {
    const error = new Error("Slug finnes allerede.");
    error.status = 409;
    error.kode = "DUPLIKAT_SLUG";
    error.melding = "Slug finnes allerede.";
    throw error;
  }

  hytter.push(hytte);
  return hytte;
}

export async function oppdaterHytte(slug, hytte) {
  const indeks = hytter.findIndex((eksisterende) => eksisterende.slug === slug);
  if (indeks === -1) return null;

  hytter[indeks] = { ...hytte, slug };
  return hytter[indeks];
}

export async function slettHytte(slug) {
  const indeks = hytter.findIndex((hytte) => hytte.slug === slug);
  if (indeks === -1) return false;

  hytter.splice(indeks, 1);
  return true;
}
