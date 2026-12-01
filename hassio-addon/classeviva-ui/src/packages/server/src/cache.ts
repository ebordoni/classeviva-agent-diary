import type {
  AgendaResponse,
  AssenzeResponse,
  CompitiEstrattiResponse,
  CompitoEstratto,
  LezioniResponse,
  MaterieResponse,
  VotiResponse,
} from "@classeviva/core";
import {
  AIService,
  associaDocentiAiCompiti,
  ClassevivaClient,
} from "@classeviva/core";
import Keyv from "keyv";
import { FileStore } from "./fileStore.js";

const TTL = {
  lezioni: 6 * 60 * 60 * 1000,
  voti: 12 * 60 * 60 * 1000,
  assenze: 12 * 60 * 60 * 1000,
  agenda: 6 * 60 * 60 * 1000,
  materie: 24 * 60 * 60 * 1000,
};

const cachePath = process.env.CACHE_DB_PATH ?? "./cache_ui.json";

export const fileStore = new FileStore(cachePath);

const store = new Keyv({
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
  refresh = false,
): Promise<{ data: T; fromCache: boolean }> {
  const cached = refresh ? undefined : await store.get<T>(cacheKey);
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
  return getOrFetch(
    key("lezioni", client.datiUtente!.id, inizio, fine),
    TTL.lezioni,
    () => client.lezioniDaA(inizio, fine),
    refresh,
  );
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

export async function getCompiti(
  client: ClassevivaClient,
  inizio: string,
  fine: string,
  ai: AIService,
): Promise<{ data: CompitiEstrattiResponse; fromCache: boolean }> {
  const oggi = new Date().toISOString().split("T")[0];

  const dates: string[] = [];
  const cur = new Date(inizio + "T00:00:00");
  const end = new Date(fine + "T00:00:00");
  while (cur <= end) {
    dates.push(cur.toISOString().split("T")[0]);
    cur.setDate(cur.getDate() + 1);
  }

  const cached = await Promise.all(
    dates.map((d) =>
      store
        .get<CompitiEstrattiResponse>(
          key("compiti_giorno", client.datiUtente!.id, d),
        )
        .then((v) => ({ date: d, value: v })),
    ),
  );

  // Le entry create prima dell'aggiunta del docente sono compatibili, ma non
  // possono mostrarlo. Al primo utilizzo le completiamo dalle lezioni originali
  // senza consumare una nuova chiamata AI. Un eventuale errore non invalida la
  // cache già disponibile.
  const cachedDaAggiornare = cached.filter(
    (entry) =>
      entry.value &&
      !entry.value.metadata.errore &&
      !entry.value.metadata.docenti_associati,
  );
  if (cachedDaAggiornare.length > 0) {
    try {
      const lezioniCache = await client.lezioniDaA(
        cachedDaAggiornare[0]!.date,
        cachedDaAggiornare[cachedDaAggiornare.length - 1]!.date,
      );
      await Promise.all(
        cachedDaAggiornare.map(async (entry) => {
          const precedente = entry.value!;
          const aggiornato: CompitiEstrattiResponse = {
            ...precedente,
            compiti: associaDocentiAiCompiti(
              precedente.compiti,
              lezioniCache.lessons,
            ),
            metadata: { ...precedente.metadata, docenti_associati: true },
          };
          entry.value = aggiornato;
          await store.set(
            key("compiti_giorno", client.datiUtente!.id, entry.date),
            aggiornato,
            entry.date < oggi ? 30 * 24 * 60 * 60 * 1000 : 4 * 60 * 60 * 1000,
          );
        }),
      );
    } catch (err) {
      console.warn(
        `[cache] Impossibile associare i docenti alla cache esistente: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  const hitDates = cached.filter((c) => c.value !== undefined);
  const missDates = cached
    .filter((c) => c.value === undefined)
    .map((c) => c.date);
  const allFromCache = missDates.length === 0;

  const newByDate = new Map<string, CompitiEstrattiResponse>();

  if (missDates.length > 0) {
    const missInizio = missDates[0];
    const missFine = missDates[missDates.length - 1];
    const lezioni = await client.lezioniDaA(missInizio!, missFine!);

    const hasLessons = lezioni.lessons.length > 0;
    const aiResult = hasLessons ? await ai.estraiCompiti(lezioni) : null;

    const compitiByDate = new Map<string, CompitoEstratto[]>();
    const compitiConDocente = associaDocentiAiCompiti(
      aiResult?.compiti ?? [],
      lezioni.lessons,
    );
    for (const c of compitiConDocente) {
      const d = c.data_lezione || missInizio!;
      if (!compitiByDate.has(d)) compitiByDate.set(d, []);
      compitiByDate.get(d)!.push(c);
    }

    const lessonsByDate = new Map<string, number>();
    for (const l of lezioni.lessons) {
      lessonsByDate.set(l.evtDate, (lessonsByDate.get(l.evtDate) ?? 0) + 1);
    }

    for (const d of missDates) {
      const dayCompiti = compitiByDate.get(d) ?? [];
      // In caso di errore AI usa un TTL breve per ritentare al prossimo giro
      const ttl = aiResult?.metadata.errore
        ? 5 * 60 * 1000
        : d! < oggi!
          ? 30 * 24 * 60 * 60 * 1000
          : 4 * 60 * 60 * 1000;
      const dayResult: CompitiEstrattiResponse = {
        compiti: dayCompiti,
        metadata: {
          totale_lezioni: lessonsByDate.get(d!) ?? 0,
          totale_compiti: dayCompiti.length,
          modello_utilizzato: aiResult?.metadata.modello_utilizzato ?? "",
          timestamp: new Date().toISOString(),
          docenti_associati: true,
          ...(aiResult?.metadata.errore && { errore: aiResult.metadata.errore }),
        },
      };
      await store.set(
        key("compiti_giorno", client.datiUtente!.id, d!),
        dayResult,
        ttl,
      );
      newByDate.set(d!, dayResult);
    }
  }

  const allCompiti = [
    ...hitDates.flatMap((c) => c.value!.compiti),
    ...missDates.flatMap((d) => newByDate.get(d!)?.compiti ?? []),
  ];

  const erroreGiorno = [
    ...hitDates.map((c) => c.value),
    ...newByDate.values(),
  ].find((v) => v?.metadata.errore)?.metadata.errore;

  const merged: CompitiEstrattiResponse = {
    compiti: allCompiti,
    metadata: {
      totale_lezioni: dates.length,
      totale_compiti: allCompiti.length,
      modello_utilizzato:
        newByDate.values().next().value?.metadata.modello_utilizzato ??
        hitDates[0]?.value?.metadata.modello_utilizzato ??
        "",
      timestamp: new Date().toISOString(),
      ...(erroreGiorno && { errore: erroreGiorno }),
    },
  };

  return { data: merged, fromCache: allFromCache };
}

/** Legge dalla cache i compiti già estratti per un intervallo di date, senza chiamare l'AI. */
export async function getCachedCompiti(
  userId: string,
  inizio: string,
  fine: string,
): Promise<CompitiEstrattiResponse> {
  const dates: string[] = [];
  const cur = new Date(inizio + "T00:00:00");
  const end = new Date(fine + "T00:00:00");
  while (cur <= end) {
    dates.push(cur.toISOString().split("T")[0]!);
    cur.setDate(cur.getDate() + 1);
  }

  const cached = await Promise.all(
    dates.map((d) =>
      store.get<CompitiEstrattiResponse>(key("compiti_giorno", userId, d)),
    ),
  );

  const allCompiti: CompitoEstratto[] = cached
    .filter((v): v is CompitiEstrattiResponse => v !== undefined)
    .flatMap((v) => v.compiti);

  return {
    compiti: allCompiti,
    metadata: {
      totale_lezioni: dates.length,
      totale_compiti: allCompiti.length,
      modello_utilizzato: "",
      timestamp: new Date().toISOString(),
    },
  };
}

// ─────────────────────────────────────────────────────────────────
// Student ID ricordato (per pre-compilare il form di login)
// ─────────────────────────────────────────────────────────────────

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

export async function invalidateUser(studentId: string): Promise<void> {
  const prefixes = [
    "lezioni",
    "voti",
    "assenze",
    "agenda",
    "materie",
    "compiti_giorno",
  ];
  await Promise.all(
    prefixes.map((p) =>
      fileStore.deleteByPrefix(`classeviva:${key(p, studentId)}`),
    ),
  );
}
