import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useNavigate } from "react-router-dom";
import { accountsApi, authApi, type AccountInfo } from "../api.ts";
import AccountSwitcher from "./AccountSwitcher.tsx";

interface LayoutProps {
  children: ReactNode;
  userName: string;
  activeStudentId: string;
  accounts: AccountInfo[];
}

export default function Layout({ children, userName, activeStudentId, accounts }: LayoutProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    try { await authApi.logout(); }
    finally {
      queryClient.clear();
      navigate("/login");
    }
  }

  async function handleSwitch(studentId: string) {
    if (studentId === activeStudentId) return;
    setError("");
    setSwitching(true);
    try {
      await accountsApi.switch(studentId);
      await queryClient.cancelQueries();
      queryClient.removeQueries({ predicate: q => q.queryKey[0] !== "me" });
      await queryClient.refetchQueries({ queryKey: ["me"] });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Cambio account non riuscito.");
    } finally { setSwitching(false); }
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gray-50">
      <header className="shrink-0 bg-gray-900 text-white shadow-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">Classeviva</p>
            {userName && <p className="truncate text-xs text-gray-300">{userName}</p>}
          </div>
          <button type="button" onClick={handleLogout} disabled={switching}
            className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-gray-200 hover:bg-gray-800"
          >
            <LogOut size={16} aria-hidden="true" /> Esci
          </button>
          <div className="w-full sm:w-auto">
            <AccountSwitcher accounts={accounts} activeStudentId={activeStudentId} switching={switching}
              onSwitch={handleSwitch} onAddAccount={() => navigate("/login?addAccount=1")} />
          </div>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl px-4 py-5 md:px-6 md:py-7">
          {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}
