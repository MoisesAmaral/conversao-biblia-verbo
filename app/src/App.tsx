import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AppProvider, useApp } from "./context/AppContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import AppShell from "./components/AppShell";
import SetupModal from "./components/SetupModal";
import DesktopChrome from "./components/DesktopChrome";
import { desktop, isDesktop, offlineAsset } from "./lib/desktop";
import { supabase } from "./lib/supabase";
import { downloadBibleVersion } from "./lib/offlineBible";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import { getHymnEntryPath } from "./lib/lastHymn";
import { SessionIdleWarning } from "./components/SessionIdleWarning";
import { Spinner } from "./components/ui";

// Cada tela vira um arquivo separado: o primeiro acesso baixa só o necessário.
const Home = lazy(() => import("./pages/Home"));
const Bible = lazy(() => import("./pages/Bible"));
const Chapter = lazy(() => import("./pages/Chapter"));
const Search = lazy(() => import("./pages/Search"));
const HymnDetail = lazy(() => import("./pages/HymnDetail"));
const Launcher = lazy(() => import("./pages/Launcher"));
const Presentation = lazy(() => import("./pages/Presentation"));
const Admin = lazy(() => import("./pages/Admin"));
const Seller = lazy(() => import("./pages/Seller"));
const Folders = lazy(() => import("./pages/Folders"));
const FolderDetail = lazy(() => import("./pages/FolderDetail"));
const PresentationEditor = lazy(() => import("./pages/PresentationEditor"));
const PresentationViewer = lazy(() => import("./pages/PresentationViewer"));
const LiveQueue = lazy(() => import("./pages/LiveQueue"));
const Settings = lazy(() => import("./pages/Settings"));

function ShellApp() {
  const { profile, isAdmin, isSeller, currentVersion, books } = useApp();
  const [showSetup, setShowSetup] = useState(false);

  // App Windows, primeiro uso: baixa a versão padrão para já funcionar sem internet.
  useEffect(() => {
    if (!desktop || !currentVersion || books.length === 0 || !navigator.onLine) return;
    desktop.bible.list().then((local) => {
      if (local.length === 0) downloadBibleVersion(currentVersion, books, () => {}).catch(() => {});
    });
  }, [currentVersion?.id, books.length]);

  // App Windows: guarda o logo da igreja enquanto há internet, para a Tela 2 offline.
  useEffect(() => {
    if (!desktop || !profile?.church_logo_path || !navigator.onLine) return;
    void fetch(offlineAsset(supabase.storage.from("church-logos").getPublicUrl(profile.church_logo_path).data.publicUrl)).catch(() => {});
  }, [profile?.church_logo_path]);
  // Administradores e vendedores usam painéis operacionais, não uma igreja.
  // Eles podem abrir Configurações depois, se desejarem personalizar o app.
  const needsSetup = profile !== null && !profile.church_name && !isAdmin && !isSeller;
  // Admin usa o mesmo app que qualquer igreja (Bíblia, Harpa, Ao vivo etc.) e
  // acessa o painel administrativo por um ícone próprio na Rail — só o
  // vendedor continua com "/" reservado ao painel dele, que é tudo que usa.
  const homeTarget = isSeller ? "/seller" : null;

  return (
    <>
      <AppShell onOpenSettings={() => setShowSetup(true)}>
        <Suspense fallback={<div className="flex-1 grid place-items-center"><Spinner /></div>}>
        <Routes>
          <Route path="/" element={homeTarget ? <Navigate to={homeTarget} replace /> : <Home />} />
          <Route path="/bible" element={<Bible />} />
          <Route path="/chapter/:bookId/:chapter" element={<Chapter />} />
          <Route path="/search" element={<Search />} />
          <Route path="/hymns" element={<Navigate to={getHymnEntryPath()} replace />} />
          <Route path="/hymns/:number" element={<HymnDetail />} />
          <Route path="/folders" element={<Folders />} />
          <Route path="/folders/:folderId" element={<FolderDetail />} />
          <Route path="/folders/:folderId/presentations/:presentationId/edit" element={<PresentationEditor />} />
          <Route path="/folders/:folderId/presentations/:presentationId/present" element={<PresentationViewer />} />
          <Route path="/live" element={<LiveQueue />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/launcher" element={<Launcher />} />
          {/* Painéis internos: quem não tem o papel volta ao início, sem mensagem. */}
          <Route path="/admin" element={isAdmin ? <Admin /> : <Navigate to="/" replace />} />
          <Route path="/seller" element={isSeller ? <Seller /> : <Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </AppShell>

      {(showSetup || needsSetup) && <SetupModal onClose={needsSetup ? undefined : () => setShowSetup(false)} />}
    </>
  );
}

// A Tela 2 (rota /presentation) fica fora do AppShell de propósito — é uma janela
// separada, tela cheia, sem sidebar/header, aberta via window.open() a partir do
// AppContext.
function AuthenticatedApp() {
  const { loading, error } = useApp();

  if (loading) return null;

  if (error) {
    return (
      <div className="fixed inset-0 bg-bg text-fg flex items-center justify-center p-6">
        <div className="max-w-sm text-center">
          <p className="m-0 mb-2 text-title-sm">Não foi possível carregar</p>
          <p className="m-0 text-body-sm text-danger">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/presentation" element={<Suspense fallback={<div className="fixed inset-0 bg-black" />}><Presentation /></Suspense>} />
      <Route path="/*" element={<ShellApp />} />
    </Routes>
  );
}

function Root() {
  const { session, loading } = useAuth();

  if (loading) return null;

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            {session && (
              <AppProvider>
                <AuthenticatedApp />
              </AppProvider>
            )}
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      {isDesktop && window.location.pathname !== "/presentation" && <DesktopChrome />}
      <AuthProvider>
        <Root />
        <SessionIdleWarning />
      </AuthProvider>
    </ThemeProvider>
  );
}
