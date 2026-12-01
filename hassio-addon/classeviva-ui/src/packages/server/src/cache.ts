import type {
  AgendaResponse,
  AssenzeResponse,
  ClassevivaClient,
  Lezione,
  LezioniResponse,
  MaterieResponse,
  VotiResponse,
} from "@classeviva/core";
import Keyv from "keyv";
import { FileStore } from "./fileStore.js";
import { schoolDays, schoolToday } from "./school-dates.js";

const TTL = {
  lezioni: 6 * 60 * 60 * 1000,
  voti: 12 * 60 * 60 * 1000,
  assenze: 12 * 60 * 60 * 1000,
  agenda: 6 * 60 * 60 * 1000,
  materie: 24 * 60 * 60 * 1000,
};

const cachePath = process.env.CACHE_DB_PATH ?? "./cache_ui.json";

export const fileStore = new FileStore(cachePath);

export const store = new Keyv({
  store: fileStore,
  namespace: "classeviva",
});

store.on("error", (err) => console.error("[cache] Errore store:", err));

setInterval(
  () => {
    fileStore
      .gc()
      .then((n) => {
        if (n > 0) console.log(`[cache] GC: rimosse ${n} chiavi scadute`);
      })
      .catch(() => {});
  },
  2 * 60 * 60 * 1000,
).unref();

function key(...parts: (string | number)[]): string {
  return parts.join(":");
}

async function getOrFetch<T>(
  cacheKey: string,
  ttl: number,
  fetcher: () => Promise<T>,
): Promise<{ data: T; fromCache: boolean }> {
  const cached = await store.get<T>(cacheKey);
  if (cached !== undefined) {
    return { data: cached, fromCache: true };
  }
  const data = await fetcher();
  await store.set(cacheKey, data, ttl);
  return { data, fromCache: false };
}

export async function getLezioni(
  client: ClassevivaClient,
  inizio: string,
  fine: string,
  refresh = false,
): Promise<{ data: LezioniResponse; fromCache: boolean }> {
  const days = schoolDays(inizio, fine);
  const profile = cacheProfile(client);
  const cacheKey = (day: string) => key("lezioni_giorno", profile, day);
  const entries = refresh ? days.map(() => undefined) :
    await Promise.all(days.map(day => store.get<Lezione[]>(cacheKey(day))));
  const fromCache = entries.every(entry => entry !== undefined);
  const today = schoolToday();

  for (let first = 0; first < days.length; first++) {
    if (entries[first] !== undefined) continue;
    let last = first;
    while (last + 1 < days.length && entries[last + 1] === undefined) last++;
    const data = await client.lezioniDaA(days[first]!, days[last]!);
    if (!Array.isArray(data.lessons)) throw new Error("Risposta lezioni non valida.");
    const lessonsByDay = new Map<string, Lezione[]>();
    for (const lesson of data.lessons) {
      const lessons = lessonsByDay.get(lesson.evtDate) ?? [];
      lessons.push(lesson);
      lessonsByDay.set(lesson.evtDate, lessons);
    }
    for (let index = first; index <= last; index++) {
      const day = days[index]!;
      const lessons = lessonsByDay.get(day) ?? [];
      entries[index] = lessons;
      const ttl = refresh || day < today ? 24 * 60 * 60 * 1000 : TTL.lezioni;
      await store.set(cacheKey(day), lessons, ttl);
    }
    first = last;
  }
  return { data: { lessons: entries.flatMap(entry => entry ?? []) }, fromCache };
}

export function cacheProfile(client: ClassevivaClient): string {
  return client.esportaSessioneSpid()?.ident ?? client.datiUtente!.id;
}

export async function getVoti(
  client: ClassevivaClient,
): Promise<{ data: VotiResponse; fromCache: boolean }> {
  return getOrFetch(key("voti", client.datiUtente!.id), TTL.voti, () =>
    client.voti(),
  );
}

export async function getAssenze(
  client: ClassevivaClient,
): Promise<{ data: AssenzeResponse; fromCache: boolean }> {
  return getOrFetch(key("assenze", client.datiUtente!.id), TTL.assenze, () =>
    client.assenze(),
  );
}

export async function getAgenda(
  client: ClassevivaClient,
  inizio: string,
  fine: string,
): Promise<{ data: AgendaResponse; fromCache: boolean }> {
  return getOrFetch(
    key("agenda", client.datiUtente!.id, inizio, fine),
    TTL.agenda,
    () => client.agendaDaA(inizio, fine),
  );
}

export async function getMaterie(
  client: ClassevivaClient,
): Promise<{ data: MaterieResponse; fromCache: boolean }> {
  return getOrFetch(key("materie", client.datiUtente!.id), TTL.materie, () =>
    client.materie(),
  );
}

export async function saveStudentId(studentId: string): Promise<void> {
  await store.set("saved_student_id", studentId, 365 * 24 * 60 * 60 * 1000);
}

export async function getSavedStudentId(): Promise<string | undefined> {
  return store.get<string>("saved_student_id");
}

export async function clearSavedStudentId(): Promise<void> {
  await store.delete("saved_student_id");
}

// ─────────────────────────────────────────────────────────────────
// Invalidazione manuale (es. dopo logout o su richiesta utente)
// ─────────────────────────────────────────────────────────────────

export async function invalidateUser(studentId: string, profile = studentId): Promise<void> {
  const prefixes = [
    "lezioni",
    "voti",
    "assenze",
    "agenda",
    "materie",
    "compiti_giorno",
  ];
  await Promise.all(
    [
      ...prefixes.map(p => key(p, studentId) + ":"),
      ...["lezioni_giorno", "compiti_ai"].map(p => key(p, profile) + ":"),
      key("compiti_registro", profile) + ":",
    ].map(prefix => fileStore.deleteByPrefix(`classeviva:${prefix}`)),
  );
}
