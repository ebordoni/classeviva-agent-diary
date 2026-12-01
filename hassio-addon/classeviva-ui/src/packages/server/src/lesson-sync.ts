import { AccessoSpidRichiesto, NonAccesso, PasswordNonValida } from "@classeviva/core";
import { loadAccounts, publicAccount, requireSpidLogin } from "./accounts.js";
import { getLezioni } from "./cache.js";
import { accountClient } from "./clients.js";
import { clearClientByStudentId, getClientByStudentId } from "./session.js";

const rome = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short",
});
const notificationId = "classeviva_ui_login_required";

function daysBefore(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

async function notifyHomeAssistant(message: string): Promise<void> {
  const token = process.env.SUPERVISOR_TOKEN;
  if (!token) return;
  const action = message ? "create" : "dismiss";
  const response = await fetch(`http://supervisor/core/api/services/persistent_notification/${action}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      notification_id: notificationId,
      ...(message ? { title: "Classeviva: accesso da ripristinare", message } : {}),
    }),
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Home Assistant HTTP ${response.status}`);
}

export function createLessonSync(time: string) {
  const checked = new Map<string, string>();
  const rejectedPasswords = new Set<string>();
  let published: string | undefined;
  let running = false;

  return async (now = new Date()): Promise<void> => {
    if (running) return;
    running = true;
    try {
      const local = rome.format(now);
      const today = local.slice(0, 10);
      const slot = local.slice(11) >= time ? today : daysBefore(today, 1);
      const start = daysBefore(today, 7);
      const accounts = await loadAccounts();
      const ids = new Set(accounts.map(account => account.studentId));
      for (const id of checked.keys()) {
        if (!ids.has(id)) {
          checked.delete(id);
          rejectedPasswords.delete(id);
        }
      }

      for (const account of accounts) {
        const id = account.studentId;
        if (publicAccount(account).needsLogin) {
          checked.delete(id);
          continue;
        }
        const passwordReconnected = rejectedPasswords.has(id) && getClientByStudentId(id)?.connesso;
        if (checked.get(id) === slot && !passwordReconnected) continue;

        try {
          const client = await accountClient(id);
          const session = client.esportaSessioneSpid();
          try {
            await getLezioni(client, start, today, true);
          } catch (error) {
            if (error instanceof AccessoSpidRichiesto && session) {
              await requireSpidLogin(id, session);
            }
            if (!(error instanceof NonAccesso) || account.authType === "spid") throw error;
            if (getClientByStudentId(id) === client) clearClientByStudentId(id);
            await getLezioni(await accountClient(id), start, today, true);
          }
          checked.set(id, slot);
          rejectedPasswords.delete(id);
          console.log("[lezioni] Download completato per un profilo.");
        } catch (error) {
          if (error instanceof PasswordNonValida && account.authType !== "spid") {
            rejectedPasswords.add(id);
            checked.set(id, slot);
          } else if (!(error instanceof AccessoSpidRichiesto)) {
            console.warn("[lezioni] Download non completato per un profilo. Nuovo tentativo al prossimo controllo.");
          }
        }
      }

      const blocked = (await loadAccounts())
        .filter(account => publicAccount(account).needsLogin ||
          (account.authType !== "spid" && rejectedPasswords.has(account.studentId)))
        .map(account => account.nome || account.studentId);
      const message = blocked.length
        ? `Download delle lezioni sospeso per: ${blocked.join(", ")}. Apri Classeviva in Home Assistant e ripeti il collegamento o aggiorna le credenziali.`
        : "";
      if (message !== published) {
        await notifyHomeAssistant(message);
        published = message;
      }
    } finally {
      running = false;
    }
  };
}

export function startLessonSync(): void {
  const configuredTime = process.env.LESSON_SYNC_TIME ?? "";
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(configuredTime) ? configuredTime : "18:00";
  const sync = createLessonSync(time);
  const tick = () => sync().catch(() => {
    console.warn("[lezioni] Controllo degli account o notifica Home Assistant non completati. Nuovo tentativo al prossimo controllo.");
  });
  void tick();
  setInterval(tick, 5 * 60_000).unref();
}
