import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { gameData } from "../data";
import { GuidePage } from "../features/guide/GuidePage";
import { LibraryPage } from "../features/library/LibraryPage";
import { MathPage } from "../features/math/MathPage";
import { OptimizerProvider } from "../features/optimizer/OptimizerContext";
import type { OptimizerClient } from "../features/optimizer/queue";
import { PlannerProvider } from "../features/planner/PlannerContext";
import { PlannerPage } from "../features/planner/PlannerPage";
import { TormentsPage } from "../features/torments/TormentsPage";
import { VaultsPage } from "../features/vaults/VaultsPage";
import { TowerPage } from "../features/tower/TowerPage";
import { AppErrorBoundary } from "./AppErrorBoundary";
import { RouteErrorBoundary } from "./RouteErrorBoundary";

function Layout() {
  const location = useLocation();
  return (
    <>
      <Header />
      <main>
        <RouteErrorBoundary resetKey={location.key}>
          <Outlet />
        </RouteErrorBoundary>
      </main>
      <Footer />
    </>
  );
}

function NotFound() {
  return (
    <section>
      <h1>Page not found</h1>
      <Link to="/planner">Back to planner</Link>
    </section>
  );
}

/**
 * `optimizerClient` is for tests; without it the provider makes its own (a Web Worker where there is one). The app's
 * boundary sits above the providers, so it also catches what they throw, such as the engine in PlannerProvider; the
 * route's boundary, inside the layout, keeps the header and footer for an error in a page.
 */
export function AppRoutes({ optimizerClient }: { optimizerClient?: OptimizerClient } = {}) {
  return (
    <AppErrorBoundary>
      <Routes>
        <Route element={<OptimizerProvider client={optimizerClient}><PlannerProvider><Layout /></PlannerProvider></OptimizerProvider>}>
          <Route index element={<PlannerPage />} />
          <Route path="planner" element={<PlannerPage />} />
          <Route path="b/:payload" element={<PlannerPage />} />
          <Route path="torments" element={<Navigate to="/torments/i" replace />} />
          <Route path="torments/:id" element={<TormentsPage />} />
          <Route path="vaults" element={<Navigate to={`/vaults/${gameData.vaults[0]!.id}`} replace />} />
          <Route path="vaults/:id" element={<VaultsPage />} />
          <Route path="library" element={<Navigate to="/library/weapons" replace />} />
          <Route path="library/:category" element={<LibraryPage />} />
          <Route path="guide" element={<GuidePage />} />
          <Route path="math" element={<MathPage />} />
          <Route path="tower" element={<TowerPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AppErrorBoundary>
  );
}
