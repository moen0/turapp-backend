import { Router } from "express";
import {
    hentHytter,
    hentHytte,
    settInnHytte,
    oppdaterHytte,
    slettHytte,
} from "../services/minnelager.js";

const ruter = Router();

function gyldigHytte(hytte) {
    return (
        hytte &&
        typeof hytte.slug === "string" &&
        hytte.slug.trim() &&
        typeof hytte.navn === "string" &&
        hytte.navn.trim() &&
        typeof hytte.sted === "string" &&
        hytte.sted.trim() &&
        Number(hytte.sengeplasser) > 0 &&
        Number(hytte.prisPerNatt) >= 0
    );
}

ruter.get("/", async (req, res, next) => {
    try {
        const resultat = await hentHytter(req.query);
        res.status(200).json(resultat);
    } catch (error) {
        next(error);
    }
});

ruter.get("/:slug", async (req, res, next) => {
    try {
        const hytte = await hentHytte(req.params.slug);
        if (!hytte) {
            return res.status(404).json({
                kode: "HYTTE_IKKE_FUNNET",
                melding: "Fant ikke hytta.",
            });
        }
        res.status(200).json(hytte);
    } catch (error) {
        next(error);
    }
});

ruter.post("/", async (req, res, next) => {
    try {
        if (!gyldigHytte(req.body)) {
            return res.status(400).json({
                kode: "UGYLDIG_HYTTE",
                melding: "Hytte-dataene er ugyldige eller mangler obligatoriske felt.",
            });
        }

        const hytte = await settInnHytte(req.body);
        res.status(201).json(hytte);
    } catch (error) {
        next(error);
    }
});

ruter.put("/:slug", async (req, res, next) => {
    try {
        if (!gyldigHytte(req.body)) {
            return res.status(400).json({
                kode: "UGYLDIG_HYTTE",
                melding: "Hytte-dataene er ugyldige eller mangler obligatoriske felt.",
            });
        }

        const hytte = await oppdaterHytte(req.params.slug, req.body);
        if (!hytte) {
            return res.status(404).json({
                kode: "HYTTE_IKKE_FUNNET",
                melding: "Fant ikke hytta.",
            });
        }
        res.status(200).json(hytte);
    } catch (error) {
        next(error);
    }
});

ruter.delete("/:slug", async (req, res, next) => {
    try {
        const slettet = await slettHytte(req.params.slug);
        if (!slettet) {
            return res.status(404).json({
                kode: "HYTTE_IKKE_FUNNET",
                melding: "Fant ikke hytta.",
            });
        }
        res.status(204).end();
    } catch (error) {
        next(error);
    }
});

export default ruter;