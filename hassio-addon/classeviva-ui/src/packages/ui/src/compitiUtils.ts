import type { CompitoEstratto } from "./types.ts";

const romeDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Rome",
  dateStyle: "short",
});

export function compitiVisibili(compiti: CompitoEstratto[], now = new Date()) {
  const oggi = romeDate.format(now);
  const precedente = new Date(`${oggi}T00:00:00Z`);
  precedente.setUTCDate(precedente.getUTCDate() - 1);
  const ieri = precedente.toISOString().slice(0, 10);
  return {
    oggi,
    visibili: compiti.filter(compito => (compito.scadenza || compito.data_lezione) >= ieri),
  };
}
