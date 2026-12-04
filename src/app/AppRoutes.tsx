import { Link, Navigate, Outlet, Route, Routes } from "react-router";
import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { LibraryPage } from "../features/library/LibraryPage";
import { MathPage } from "../features/math/MathPage";
import { Placeholder } from "./Placeholder";

function Layout() {
  return (
    <>
      <Header />
      <main>
        <Outlet />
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

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Placeholder title="Planner" />} />
        <Route path="planner" element={<Placeholder title="Planner" />} />
        <Route path="torments" element={<Placeholder title="Torments" />} />
        <Route path="library" element={<Navigate to="/library/weapons" replace />} />
        <Route path="library/:category" element={<LibraryPage />} />
        <Route path="math" element={<MathPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
