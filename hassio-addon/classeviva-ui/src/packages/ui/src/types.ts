export interface CompitoEstratto {
  testo: string;
  materia: string;
  docente?: string;
  data_lezione: string;
  scadenza: string;
  note?: string;
  fonte?: "registro";
}

export interface CompitiResponse {
  compiti: CompitoEstratto[];
  metadata: {
    totale_lezioni: number;
    totale_compiti: number;
    modello_utilizzato: string;
    timestamp: string;
    errore?: string;
    analizzata: boolean;
    fonte_registro?: "ok" | "non_disponibile" | "errore";
  };
  fromCache?: boolean;
}
