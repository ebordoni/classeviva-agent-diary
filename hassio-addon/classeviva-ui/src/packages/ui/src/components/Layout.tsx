import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BookOpen,
  Brain,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  RefreshCw,
  Star,
  Users,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import type { AccountInfo } from "../api.ts";
import { accountsApi, authApi, cacheApi } from "../api.ts";
import AccountSwitcher from "./AccountSwitcher.tsx";

interface NavItem {
  to: string;
  icon: ReactNode;
  label: string;
}

const navItems: NavItem[] = [
  { to: "/", icon: <LayoutDashboard size={18} />, label: "Dashboard" },
  { to: "/lezioni", icon: <BookOpen size={18} />, label: "Lezioni" },
  { to: "/materie", icon: <BookOpen size={18} />, label: "Materie" },
  { to: "/voti", icon: <Star size={18} />, label: "Voti" },
  { to: "/assenze", icon: <Users size={18} />, label: "Assenze" },
  { to: "/compiti", icon: <Brain size={18} />, label: "Compiti AI" },
  { to: "/avvisi", icon: <Megaphone size={18} />, label: "Avvisi" },
  { to: "/bacheca", icon: <Bell size={18} />, label: "Bacheca" },
];

interface LayoutProps {
  children: ReactNode;
  userName: string;
  activeStudentId: string;
  accounts: AccountInfo[];
  mobileAuth: boolean;
}

function isMobileViewport() {
  return typeof window !== "undefined" && window.innerWidth < 768;
}

export default function Layout({
  children,
  userName,
  activeStudentId,
  accounts,
  mobileAuth,
}: LayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState("");
  const [isMobile, setIsMobile] = useState(isMobileViewport);
  // Mobile: overlay open/closed — Desktop: expanded/collapsed
  const [sidebarOpen, setSidebarOpen] = useState(!isMobileViewport());
  const prevMobileRef = useRef(isMobile);

  useEffect(() => {
    const onResize = () => {
      const mobile = isMobileViewport();
      if (mobile !== prevMobileRef.current) {
        prevMobileRef.current = mobile;
        setIsMobile(mobile);
        setSidebarOpen(!mobile);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Chiude la sidebar su navigazione (solo mobile)
  useEffect(() => {
    if (isMobile) setSidebarOpen(false);
  }, [location.pathname, isMobile]);

  async function handleLogout() {
    try {
      await authApi.logout();
    } finally {
      queryClient.clear();
      navigate("/login");
    }
  }

  async function handleRefresh() {
    try {
      await cacheApi.invalida();
      queryClient.invalidateQueries();
    } catch {
      // ignora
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
      queryClient.invalidateQueries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cambio account non riuscito.");
    } finally {
      setSwitching(false);
    }
  }

  const expanded = sidebarOpen;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Backdrop mobile */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={[
          "flex flex-col bg-gray-900 text-gray-100 shrink-0 transition-all duration-300 ease-in-out overflow-hidden",
          isMobile
            ? `fixed top-0 left-0 h-full z-30 w-64 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`
            : `relative h-full z-auto ${expanded ? "w-56" : "w-14"}`,
        ].join(" ")}
      >
        {/* Header */}
        <div className="px-3 py-4 border-b border-gray-700 shrink-0">
          <div
            className={`flex items-center ${expanded ? "justify-between" : "justify-center"}`}
          >
            {expanded && isMobile && (
              <span className="text-base font-bold tracking-tight whitespace-nowrap">
                🏫 Classeviva
              </span>
            )}
            {/* Toggle solo su desktop */}
            {!isMobile && (
              <button
                onClick={() => setSidebarOpen((v) => !v)}
                className="p-1 text-gray-400 hover:text-white transition-colors rounded"
                title={expanded ? "Comprimi menu" : "Espandi menu"}
              >
                {expanded ? (
                  <ChevronLeft size={16} />
                ) : (
                  <ChevronRight size={16} />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-2">
          {navItems.filter(item => !mobileAuth || !["/voti", "/avvisi", "/bacheca"].includes(item.to)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              title={!expanded && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                [
                  "flex items-center py-2.5 text-sm transition-colors",
                  expanded ? "gap-3 px-4" : "justify-center px-0",
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-gray-300 hover:bg-gray-800 hover:text-white",
                ].join(" ")
              }
            >
              {item.icon}
              {expanded && item.label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div
          className={`py-3 border-t border-gray-700 space-y-1 ${expanded ? "px-3" : "px-1"}`}
        >
          <button
            onClick={handleRefresh}
            title={!expanded && !isMobile ? "Aggiorna cache" : undefined}
            className={[
              "flex items-center gap-2 w-full py-2 text-sm text-gray-300 hover:bg-gray-800 hover:text-white rounded transition-colors",
              expanded ? "px-3" : "justify-center px-1",
            ].join(" ")}
          >
            <RefreshCw size={16} />
            {expanded && "Aggiorna cache"}
          </button>
          <button
            onClick={handleLogout}
            title={!expanded && !isMobile ? "Logout" : undefined}
            className={[
              "flex items-center gap-2 w-full py-2 text-sm text-gray-300 hover:bg-red-900 hover:text-white rounded transition-colors",
              expanded ? "px-3" : "justify-center px-1",
            ].join(" ")}
          >
            <LogOut size={16} />
            {expanded && "Logout"}
          </button>
        </div>
      </aside>

      {/* Area principale */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Top bar — sempre visibile, così il cambio utente non richiede aprire la sidebar */}
        <header className="flex flex-wrap items-center gap-3 px-4 py-3 bg-gray-900 text-white shrink-0 shadow-md">
          {isMobile && (
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="p-1 text-gray-300 hover:text-white transition-colors shrink-0"
              aria-label="Apri menu"
            >
              <Menu size={22} />
            </button>
          )}
          <span className="text-base font-bold shrink-0">🏫 Classeviva</span>
          <span className="hidden sm:inline text-sm text-gray-400 truncate">
            {userName}
          </span>
          <div className="flex-1" />
          <AccountSwitcher
            accounts={accounts}
            activeStudentId={activeStudentId}
            switching={switching}
            onSwitch={handleSwitch}
            onAddAccount={() => navigate("/login?addAccount=1")}
          />
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-4 py-4 md:px-6 md:py-6">
            {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 text-red-700 p-3 text-sm">{error}</p>}
            {mobileAuth && location.pathname === "/" && <p className="mb-4 rounded-lg bg-indigo-50 text-indigo-900 p-3 text-sm">Accesso SPID/CIE: sono disponibili lezioni, materie, assenze e Compiti AI. Voti, avvisi e bacheca non sono ancora supportati da questo collegamento.</p>}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
