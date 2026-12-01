import { Navigate, Route, Routes } from "react-router-dom";
import { homeFor, useAuth } from "./auth";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Catalog from "./pages/Catalog";
import MyLoans from "./pages/MyLoans";
import Requests from "./pages/Requests";
import EquipmentAdmin from "./pages/EquipmentAdmin";
import UsersAdmin from "./pages/UsersAdmin";
import LabsAdmin from "./pages/LabsAdmin";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={homeFor(user.role)} replace /> : <Login />} />
      <Route
        element={
          <RequireRole>
            <Layout />
          </RequireRole>
        }
      >
        <Route index element={<Navigate to={user ? homeFor(user.role) : "/login"} replace />} />
        <Route path="inicio" element={<RequireRole roles={["ADMIN", "ENCARGADO"]}><Dashboard /></RequireRole>} />
        <Route path="catalogo" element={<Catalog />} />
        <Route path="mis-prestamos" element={<RequireRole roles={["ALUMNO"]}><MyLoans /></RequireRole>} />
        <Route path="solicitudes" element={<RequireRole roles={["ADMIN", "ENCARGADO"]}><Requests /></RequireRole>} />
        <Route path="equipos" element={<RequireRole roles={["ADMIN"]}><EquipmentAdmin /></RequireRole>} />
        <Route path="laboratorios" element={<RequireRole roles={["ADMIN"]}><LabsAdmin /></RequireRole>} />
        <Route path="usuarios" element={<RequireRole roles={["ADMIN"]}><UsersAdmin /></RequireRole>} />
        <Route path="perfil" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
