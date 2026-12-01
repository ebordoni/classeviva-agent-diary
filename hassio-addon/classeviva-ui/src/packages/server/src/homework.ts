import { createHash } from "node:crypto";
import {
  ErroreHTTP, FunzionalitaNonDisponibile, NonAccesso,
  type AIService, type ClassevivaClient, type CompitoEstratto, type CompitiEstrattiResponse, type Lezione,
} from "@classeviva/core";
import { cacheProfile, getLezioni, store } from "./cache.js";
import { isSchoolDate, schoolDays, schoolToday } from "./school-dates.js";

type Homework = CompitoEstratto & { fonte?: "registro" };
type Registry = { stato: "ok" | "non_disponibile" | "errore"; compiti: Homework[] };
type DayAnalysis = { fingerprint: string; data: CompitiEstrattiResponse };

const analysisKey = (profile: string, day: string) => `compiti_ai:${profile}:${day}`;
const registryKey = (profile: string) => `compiti_registro:${profile}:index`;
const pendingAnalyses = new Map<string, ReturnType<typeof analyze>>();

function field(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parseRegistryItem(value: unknown): Homework | undefined {
  if (!value || typeof value !== "object") return;
  const item = value as Record<string, unknown>;
  const testo = field(item.homeworkDesc) || field(item.text);
  const assigned = (field(item.assignmentDate) || field(item.date)).slice(0, 10);
  const due = (field(item.expiryDate) || field(item.dueDate)).slice(0, 10);
  if (!testo || (!isSchoolDate(assigned) && !isSchoolDate(due))) return;
  const hasMaterials = [item.attachments, item.teacherFiles, item.teacherLinks]
    .some(entries => Array.isArray(entries) && entries.length > 0);
  return {
    testo,
    materia: field(item.subjectDesc) || "Materia non indicata",
    docente: field(item.teacherName) || undefined,
    data_lezione: isSchoolDate(assigned) ? assigned : due,
    scadenza: isSchoolDate(due) ? due : "",
    note: hasMaterials ? "Allegati o link disponibili in ClasseViva." : null,
    fonte: "registro",
  };
}

async function loadRegistry(client: ClassevivaClient, profile: string) {
  const cached = await store.get<Registry>(registryKey(profile));
  if (cached) return { registry: cached, fromCache: true };
  let registry: Registry;
  try {
    const data = await client.compiti();
    if (!Array.isArray(data.items)) throw new Error("Risposta compiti non valida.");
    registry = { stato: "ok", compiti: data.items.map(parseRegistryItem).filter(item => item !== undefined) };
  } catch (error) {
    if (error instanceof NonAccesso) throw error;
    const unsupported = error instanceof FunzionalitaNonDisponibile ||
      (error instanceof ErroreHTTP && [401, 403, 404, 405, 501].includes(error.statusCode));
    registry = { stato: unsupported ? "non_disponibile" : "errore", compiti: [] };
  }
  if (registry.stato !== "errore") await store.set(registryKey(profile), registry, 10 * 60_000);
  return { registry, fromCache: false };
}

function merge(days: CompitiEstrattiResponse[], registry: Registry | undefined, inizio: string, fine: string) {
  const compiti = new Map<string, Homework>();
  const normalize = (text: string) => text.toLocaleLowerCase("it").replace(/[\p{P}\s]+/gu, " ").trim();
  const add = (item: Homework) => {
    const key = JSON.stringify([normalize(item.materia), item.scadenza || item.data_lezione, normalize(item.testo)]);
    compiti.set(key, item);
  };
  for (const day of days) day.compiti.forEach(add);
  for (const item of registry?.compiti ?? []) {
    if (item.data_lezione >= inizio && item.data_lezione <= fine) add(item);
  }
  return {
    compiti: [...compiti.values()],
    metadata: {
      totale_lezioni: days.reduce((total, day) => total + day.metadata.totale_lezioni, 0),
      totale_compiti: compiti.size,
      modello_utilizzato: days.find(day => day.metadata.modello_utilizzato)?.metadata.modello_utilizzato ?? "",
      timestamp: days.reduce((latest, day) => day.metadata.timestamp > latest ? day.metadata.timestamp : latest, ""),
      analizzata: days.length === schoolDays(inizio, fine).length,
      fonte_registro: registry?.stato,
      errore: days.find(day => day.metadata.errore)?.metadata.errore,
    },
  };
}

async function analyze(client: ClassevivaClient, inizio: string, fine: string, ai: AIService | undefined) {
  const profile = cacheProfile(client);
  const [{ data: lessons, fromCache: lessonsCached }, { registry, fromCache: registryCached }] = await Promise.all([
    getLezioni(client, inizio, fine),
    loadRegistry(client, profile),
  ]);
  const byDay = new Map<string, Lezione[]>();
  for (const lesson of lessons.lessons) {
    const items = byDay.get(lesson.evtDate) ?? [];
    items.push(lesson);
    byDay.set(lesson.evtDate, items);
  }
  const provider = process.env.AI_PROVIDER ?? "";
  const model = process.env.AI_MODEL ?? "";
  const days = await Promise.all(schoolDays(inizio, fine).map(async day => {
    const lessons = byDay.get(day) ?? [];
    const fingerprint = createHash("sha256").update(JSON.stringify([
      provider, model, lessons.map(l => [l.evtId, l.subjectDesc, l.authorName, l.lessonArg]),
    ])).digest("hex");
    const cached = await store.get<DayAnalysis>(analysisKey(profile, day));
    return { day, lessons, fingerprint, data: cached?.fingerprint === fingerprint ? cached.data : undefined };
  }));
  const misses = days.filter(day => !day.data);
  const lessonsToAnalyze = misses.flatMap(day => day.lessons);
  const result = lessonsToAnalyze.length && ai ? await ai.estraiCompiti({ lessons: lessonsToAnalyze }) : undefined;
  const aiError = lessonsToAnalyze.length && !ai
    ? "Configura ai_api_key nelle opzioni dell’add-on per analizzare le lezioni."
    : result?.metadata.errore ? "Analisi delle lezioni non riuscita. Riprova." : undefined;
  const timestamp = new Date().toISOString();
  for (const day of misses) {
    const compiti = result?.compiti.filter(item => item.data_lezione === day.day) ?? [];
    day.data = {
      compiti,
      metadata: {
        totale_lezioni: day.lessons.length, totale_compiti: compiti.length,
        modello_utilizzato: result?.metadata.modello_utilizzato ?? "", timestamp,
        ...(day.lessons.length && aiError ? { errore: aiError } : {}),
      },
    };
    if (!day.data.metadata.errore) {
      await store.set(analysisKey(profile, day.day), { fingerprint: day.fingerprint, data: day.data }, 30 * 24 * 60 * 60_000);
    }
  }
  return {
    data: merge(days.map(day => day.data!), registry, inizio, fine),
    fromCache: lessonsCached && registryCached && misses.length === 0,
  };
}

export async function getCompiti(client: ClassevivaClient, inizio: string, fine: string, ai: AIService | undefined) {
  const key = `${cacheProfile(client)}:${inizio}:${fine}`;
  const running = pendingAnalyses.get(key);
  if (running) return running;
  const operation = analyze(client, inizio, fine, ai);
  pendingAnalyses.set(key, operation);
  try { return await operation; }
  finally { pendingAnalyses.delete(key); }
}

export async function getCachedCompiti(client: ClassevivaClient, inizio: string, fine = schoolToday()) {
  const profile = cacheProfile(client);
  const [days, registry] = await Promise.all([
    Promise.all(schoolDays(inizio, fine).map(async day => {
      const current = await store.get<DayAnalysis>(analysisKey(profile, day));
      const legacy = current ? undefined : await store.get<CompitiEstrattiResponse>(`compiti_giorno:${client.datiUtente!.id}:${day}`);
      return current?.data ?? (legacy?.metadata.errore ? undefined : legacy);
    })),
    store.get<Registry>(registryKey(profile)),
  ]);
  return merge(days.filter(day => day !== undefined), registry, inizio, fine);
}
