import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { useState } from "react";
import { compitiApi, compitiCachedQueryKey } from "../api.ts";
import { compitiVisibili } from "../compitiUtils.ts";

export default function Compiti({ studentId }: { studentId: string }) {
  const queryClient = useQueryClient();
  const [giorni, setGiorni] = useState(10);
  const queryKey = compitiCachedQueryKey(giorni, studentId);
  const cached = useQuery({
    queryKey,
    queryFn: () => compitiApi.getCached(giorni),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: compitiApi.get,
    onSuccess: (_, periodo) => queryClient.invalidateQueries({
      queryKey: compitiCachedQueryKey(periodo, studentId),
    }),
  });
  const result = mutation.data ?? cached.data;
  const { oggi, visibili } = compitiVisibili(result?.compiti ?? []);
  const byDeadline = new Map<string, NonNullable<typeof result>["compiti"]>();
  for (const c of visibili) {
    const key = c.scadenza || "senza scadenza";
    if (!byDeadline.has(key)) byDeadline.set(key, []);
    byDeadline.get(key)!.push(c);
  }
  const deadlines = [...byDeadline.keys()].sort();

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">Compiti</h1>
      <form className="mb-5 flex items-center gap-2 rounded-xl border border-gray-200 bg-white p-3 sm:gap-4 sm:p-4"
        onSubmit={event => { event.preventDefault(); mutation.mutate(giorni); }}>
        <label htmlFor="giorni" className="text-sm font-medium text-gray-700">Ultimi giorni</label>
        <select id="giorni" value={giorni} disabled={mutation.isPending}
          onChange={event => { mutation.reset(); setGiorni(Number(event.target.value)); }}
          className="rounded-md border border-gray-300 bg-white px-2 py-2 text-sm text-gray-900"
        >
          {Array.from({ length: 30 }, (_, index) => index + 1).map(value =>
            <option key={value} value={value}>{value}</option>
          )}
        </select>
        <button type="submit" disabled={mutation.isPending}
          className="ml-auto rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {mutation.isPending ? "Analisi in corso…" : "Analizza"}
        </button>
      </form>
      {(mutation.error || cached.error) && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
          {(mutation.error || cached.error)?.message}
        </div>
      )}

      {result && !result.metadata.analizzata && !visibili.length && !mutation.isPending && (
        <p className="text-sm text-gray-500">Premi Analizza per cercare i compiti nel periodo selezionato.</p>
      )}
      {result && (result.metadata.analizzata || visibili.length > 0) && (
        <>
          <div className="flex items-center gap-3 mb-4">
            <p className="text-sm text-gray-500">
              {visibili.length} {visibili.length === 1 ? "compito" : "compiti"} ·{" "}
              {result.metadata.totale_lezioni} {result.metadata.totale_lezioni === 1 ? "lezione" : "lezioni"}
            </p>
          </div>

          {visibili.length === 0 && !result.metadata.errore && (
            <p className="text-gray-500 text-sm">
              Nessun compito da mostrare da ieri in avanti.
            </p>
          )}

          {result.metadata.errore && (
            <p role="status" className="bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-lg mb-4">
              {result.metadata.errore}
            </p>
          )}
          {result.metadata.fonte_registro === "non_disponibile" && (
            <p role="status" className="mb-4 text-sm text-gray-600">La sezione Compiti/Materiali non è accessibile con questo profilo.</p>
          )}
          {result.metadata.fonte_registro === "errore" && (
            <p role="status" className="mb-4 text-sm text-amber-800">Compiti/Materiali non è stato caricato. Riprova per includerlo.</p>
          )}

          {deadlines.map((deadline) => {
            const isExpired = deadline !== "senza scadenza" && deadline < oggi;
            const isScadenzaOggi = deadline === oggi;

            return (
              <div key={deadline} className="mb-4">
                <h2 className="text-sm font-semibold mb-2 flex items-center gap-2">
                  {isExpired && <span className="text-red-500">⚠️</span>}
                  {isScadenzaOggi && (
                    <span className="text-orange-500">🔴</span>
                  )}
                  <span
                    className={
                      isExpired
                        ? "text-red-600"
                        : isScadenzaOggi
                          ? "text-orange-600"
                          : "text-indigo-600"
                    }
                  >
                    {deadline === "senza scadenza"
                      ? "Senza scadenza"
                      : "Entro " + format(parseISO(deadline), "EEEE d MMMM", {
                          locale: it,
                        })}
                  </span>
                </h2>
                <div className="space-y-2">
                  {(byDeadline.get(deadline) ?? []).map((c, i) => (
                    <div
                      key={i}
                      className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3"
                    >
                      <p className="text-xs font-semibold text-indigo-600 mb-0.5">
                        {c.materia}
                        {c.docente && (
                          <span className="font-normal text-gray-500">
                            {" "}· {c.docente}
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-gray-800">{c.testo}</p>
                      {c.fonte === "registro" && <p className="mt-1 text-xs text-gray-500">Compiti/Materiali</p>}
                      {c.note && (
                        <p className="text-xs text-gray-400 mt-1">{c.note}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
