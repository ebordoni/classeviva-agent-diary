import { AIService } from "@classeviva/core";
import { Router } from "express";
import { getCachedCompiti, getCompiti } from "../homework.js";
import { asyncRoute, sendClientError } from "../http.js";
import { requireAuth } from "../middleware/auth.js";
import { isSchoolDate, schoolToday, shiftDay } from "../school-dates.js";

const router = Router();

function recentRange(value: unknown, fallback: number) {
  const days = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(days) || days < 1 || days > 30) return;
  const fine = schoolToday();
  return { inizio: shiftDay(fine, 1 - days), fine };
}

router.get("/", requireAuth, asyncRoute(async (req, res) => {
  const range = recentRange(req.query.giorni, 10);
  if (!range) return res.status(400).json({ error: "Seleziona un intervallo da 1 a 30 giorni." });
  try {
    const data = await getCachedCompiti(req.classeviva!, range.inizio, range.fine);
    return res.json({ ...data, fromCache: true });
  } catch (error) {
    return sendClientError(req, res, error);
  }
}));

router.post("/", requireAuth, asyncRoute(async (req, res) => {
  const { inizio, fine, giorni } = req.body ?? {};
  const range = inizio !== undefined || fine !== undefined
    ? typeof inizio === "string" && typeof fine === "string" &&
      isSchoolDate(inizio) && isSchoolDate(fine) && inizio <= fine &&
      Date.parse(fine) - Date.parse(inizio) <= 365 * 86_400_000
      ? { inizio, fine } : undefined
    : recentRange(giorni, 10);
  if (!range) return res.status(400).json({ error: "Intervallo di date non valido." });
  const apiKey = process.env.AI_API_KEY?.trim();
  try {
    const ai = apiKey ? new AIService({ apiKey }) : undefined;
    const result = await getCompiti(req.classeviva!, range.inizio, range.fine, ai);
    return res.json({ ...result.data, fromCache: result.fromCache });
  } catch (error) {
    return sendClientError(req, res, error);
  }
}));

export default router;
