import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

async function importTypeScriptModule(file) {
  const source = await readFile(file, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

const previousWindow = globalThis.window;
globalThis.window = { location: { pathname: "/" } };
const api = await importTypeScriptModule(
  new URL("../hassio-addon/classeviva-ui/src/packages/ui/src/api.ts", import.meta.url),
);
if (previousWindow === undefined) delete globalThis.window;
else globalThis.window = previousWindow;

const { compitiVisibili } = await importTypeScriptModule(
  new URL("../hassio-addon/classeviva-ui/src/packages/ui/src/compitiUtils.ts", import.meta.url),
);

test("l'elenco mostra le scadenze da ieri e usa la data di assegnazione se manca la scadenza", () => {
  const compiti = [
    { testo: "Scadenza passata", data_lezione: "2026-10-25", scadenza: "2026-10-30" },
    { testo: "Ieri", data_lezione: "2026-10-25", scadenza: "2026-10-31" },
    { testo: "Oggi", data_lezione: "2026-10-25", scadenza: "2026-11-01" },
    { testo: "Futuro", data_lezione: "2026-10-25", scadenza: "2026-11-05" },
    { testo: "Senza scadenza, vecchio", data_lezione: "2026-10-30", scadenza: "" },
    { testo: "Senza scadenza, assegnato ieri", data_lezione: "2026-10-31", scadenza: "" },
  ];
  const { oggi, visibili } = compitiVisibili(compiti, new Date("2026-10-31T23:15:00Z"));
  assert.equal(oggi, "2026-11-01");
  assert.deepEqual(visibili, [compiti[1], compiti[2], compiti[3], compiti[5]]);
});

test("la cache dei compiti è distinta per intervallo", () => {
  assert.deepEqual(api.compitiCachedQueryKey(7, "G1234567A"), ["compiti-cached", "G1234567A", 7]);
  assert.deepEqual(api.compitiCachedQueryKey(30, "X2345678A"), ["compiti-cached", "X2345678A", 30]);
});

test("l'avvio SPID converte la durata sul PC anche con orologi disallineati", async t => {
  const now = 1_000_000;
  t.mock.method(Date, "now", () => now);
  for (const skew of [120_000, -480_000]) {
    const response = { nonce: "a".repeat(64), expiresAt: now + skew + 299_500, expiresInMs: 299_500 };
    const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(response));
    assert.deepEqual(await api.authApi.startSpid(), { nonce: response.nonce, expiresAt: now + 299_500 });
    fetch.mock.restore();
  }
});
