import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import type { AccountInfo } from "./api.ts";
import { authApi } from "./api.ts";
import Layout from "./components/Layout.tsx";
import Compiti from "./pages/Compiti.tsx";
import Login from "./pages/Login.tsx";

function AppRoutes() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  useEffect(() => {
    const expired = (event: Event) => {
      void queryClient.cancelQueries();
      queryClient.removeQueries({ predicate: q => q.queryKey[0] !== "me" });
      queryClient.setQueryData(["me"], (old: typeof data) => ({ ...old, authenticated: false, user: undefined }));
      navigate("/login", { replace: true, state: { error: (event as CustomEvent).detail || "Accedi nuovamente al registro." } });
    };
    window.addEventListener("classeviva:login-required", expired);
    return () => window.removeEventListener("classeviva:login-required", expired);
  }, [navigate, queryClient]);
  const addAccount =
    new URLSearchParams(location.search).get("addAccount") === "1" ||
    (location.state as { addAccount?: boolean } | null)?.addAccount === true;
  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: authApi.me,
    retry: false,
    staleTime: Infinity,
  });

  if (isLoading && location.pathname !== "/login") {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  const authenticated = data?.authenticated ?? false;
  const userName = data?.user?.nome ?? "";
  const activeStudentId = data?.user?.ident ?? "";
  const accounts: AccountInfo[] = data?.accounts ?? [];

  return (
    <Routes>
      <Route
        path="/login"
        element={
          authenticated && !addAccount ? (
            <Navigate to="/" replace />
          ) : (
            <Login accounts={accounts} forceNew={addAccount} />
          )
        }
      />
      {authenticated ? (
        <Route
          path="/*"
          element={
            <Layout
              userName={userName}
              activeStudentId={activeStudentId}
              accounts={accounts}
            >
              <Routes>
                <Route path="/compiti" element={<Compiti key={activeStudentId} studentId={activeStudentId} />} />
                <Route path="*" element={<Navigate to="/compiti" replace />} />
              </Routes>
            </Layout>
          }
        />
      ) : (
        <Route path="*" element={<Navigate to="/login" replace />} />
      )}
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}
