import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, ClipboardList, MessageSquare, XCircle, MapPin } from "lucide-react";
import { api } from "../api";
import { LOAN_STATUS, formatDate } from "../labels";
import PageHeader from "../components/PageHeader";
import Loader from "../components/Loader";
import Badge from "../components/Badge";
import CategoryIcon from "../components/CategoryIcon";
import EmptyState from "../components/EmptyState";
import ConfirmModal from "../components/ConfirmModal";
import { useToast } from "../components/Toast";

const ACTIVE = ["PENDIENTE", "APROBADO"];

export default function MyLoans() {
  const toast = useToast();
  const [loans, setLoans] = useState(null);
  const [tab, setTab] = useState("activos");
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api("/loans/mine").then(setLoans).catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
  }, []);

  const cancel = async () => {
    setBusy(true);
    try {
      await api("/loans/" + cancelling.id + "/cancel", { method: "PATCH" });
      toast("Solicitud cancelada");
      setCancelling(null);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (!loans) return <Loader />;

  const shown = loans.filter((l) => (tab === "activos" ? ACTIVE.includes(l.status) : !ACTIVE.includes(l.status)));

  return (
    <>
      <PageHeader title="Mis préstamos" subtitle="Da seguimiento a tus solicitudes" />

      <div className="tabs">
        <button className={"tab" + (tab === "activos" ? " active" : "")} onClick={() => setTab("activos")}>
          Activos <span className="count">{loans.filter((l) => ACTIVE.includes(l.status)).length}</span>
        </button>
        <button className={"tab" + (tab === "historial" ? " active" : "")} onClick={() => setTab("historial")}>
          Historial <span className="count">{loans.filter((l) => !ACTIVE.includes(l.status)).length}</span>
        </button>
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={tab === "activos" ? "No tienes préstamos activos" : "Aún no tienes historial"}
          text="Explora el catálogo y solicita el equipo que necesites."
          action={<Link to="/catalogo" className="btn btn-primary">Ir al catálogo</Link>}
        />
      ) : (
        <div className="loan-list">
          {shown.map((l) => (
            <article key={l.id} className={"loan-card" + (l.overdue ? " overdue" : "")}>
              <CategoryIcon category={l.equipmentCategory} />
              <div className="loan-main">
                <div className="loan-title">
                  <strong>{l.equipmentName}</strong>
                  <Badge tone={l.overdue ? "rose" : LOAN_STATUS[l.status].tone}>{l.overdue ? "Vencido" : LOAN_STATUS[l.status].label}</Badge>
                </div>
                <span className="muted"><CalendarDays size={15} /> {formatDate(l.startDate)} <ArrowRight size={14} /> {formatDate(l.dueDate)}</span>
                <p>{l.reason}</p>
                {l.laboratoryName && <span className="muted"><MapPin size={15} /> Recógelo en {l.laboratoryName}</span>}
                {l.handledByName && (
                  <span className="muted audit">{l.status === "RECHAZADO" ? "Revisó" : "Aprobó"} {l.handledByName} el {formatDate(l.handledAt)}</span>
                )}
                {l.notes && <p className="note"><MessageSquare size={15} /> {l.notes}</p>}
                {l.overdue && <p className="note note-danger">Este préstamo ya venció, devuelve el equipo lo antes posible.</p>}
              </div>
              {l.status === "PENDIENTE" && (
                <button className="btn btn-ghost btn-sm" onClick={() => setCancelling(l)}>
                  <XCircle size={16} /> Cancelar
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      {cancelling && (
        <ConfirmModal
          title="Cancelar solicitud"
          message={"¿Seguro que quieres cancelar tu solicitud de " + cancelling.equipmentName + "?"}
          confirmLabel="Sí, cancelar"
          danger
          busy={busy}
          onConfirm={cancel}
          onClose={() => setCancelling(null)}
        />
      )}
    </>
  );
}
