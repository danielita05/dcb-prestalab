import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { homeFor, useAuth } from "../auth";
import EmptyState from "../components/EmptyState";

export default function NotFound() {
  const { user } = useAuth();
  return (
    <EmptyState
      icon={Compass}
      title="Esta página no existe"
      text="Puede que el enlace esté mal escrito o que no tengas acceso."
      action={<Link to={homeFor(user.role)} className="btn btn-primary">Volver al inicio</Link>}
    />
  );
}
