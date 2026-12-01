import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Inbox, RotateCcw, Search, X } from "lucide-react";
import { api } from "../api";
import { LOAN_STATUS, formatDate } from "../labels";
import PageHeader from "../components/PageHeader";
import Loader from "../components/Loader";
import Badge from "../components/Badge";
import CategoryIcon from "../components/CategoryIcon";
import EmptyState from "../components/EmptyState";
import ConfirmModal from "../components/ConfirmModal";
import Modal from "../components/Modal";
import { useToast } from "../components/Toast";

const TABS = [
  { key: "PENDIENTE", label: "Pendientes" },
  { key: "APROBADO", label: "Activos" },
  { key: "TODOS", label: "Todos" },
];

export default function Requests() {
  const toast = useToast();
  const [loans, setLoans] = useState(null);
  const [tab, setTab] = useState("PENDIENTE");
  const [query, setQuery] = useState("");
  const [action, setAction] = useState(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api("/loans").then(setLoans).catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    if (!loans) return [];
    const q = query.trim().toLowerCase();
    return loans.filter(
      (l) =>
        (tab === "TODOS" || l.status === tab) &&
        (!q || l.userName.toLowerCase().includes(q) || l.equipmentName.toLowerCase().includes(q))
    );
  }, [loans, tab, query]);

  const run = async () => {
    const { type, loan } = action;
    setBusy(true);
    try {
      await api("/loans/" + loan.id + "/" + type, { method: "PATCH", body: type === "reject" ? { notes } : undefined });
      toast({ approve: "Préstamo aprobado", reject: "Solicitud rechazada", return: "Devolución registrada" }[type]);
      setAction(null);
      setNotes("");
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (!loans) return <Loader />;

  const count = (key) => (key === "TODOS" ? loans.length : loans.filter((l) => l.status === key).length);

  return (
    <>
      <PageHeader title="Solicitudes" subtitle="Revisa, aprueba y registra devoluciones" />

      <div className="toolbar">
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t.key} className={"tab" + (tab === t.key ? " active" : "")} onClick={() => setTab(t.key)}>
              {t.label} <span className="count">{count(t.key)}</span>
            </button>
          ))}
        </div>
        <div className="input-icon search">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar alumno o equipo" />
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Inbox} title="Nada por aquí" text={tab === "PENDIENTE" ? "No hay solicitudes por revisar. ¡Todo al día!" : "No hay solicitudes en esta vista."} />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>Equipo</th>
                <th>Alumno</th>
                <th>Fechas</th>
                <th>Motivo</th>
                <th>Estado</th>
                <th className="right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.id}>
                  <td data-label="Equipo">
                    <div className="cell-item">
                      <CategoryIcon category={l.equipmentCategory} size={18} />
                      <div>
                        <strong>{l.equipmentName}</strong>
                        <span className="serial">{l.equipmentSerial}</span>
                      </div>
                    </div>
                  </td>
                  <td data-label="Alumno">
                    <strong>{l.userName}</strong>
                    <span className="muted block">{l.userEmail}</span>
                  </td>
                  <td data-label="Fechas"><span className="date-range">{formatDate(l.startDate)} <ArrowRight size={14} /> {formatDate(l.dueDate)}</span></td>
                  <td data-label="Motivo" className="reason">{l.reason}</td>
                  <td data-label="Estado">
                    <Badge tone={l.overdue ? "rose" : LOAN_STATUS[l.status].tone}>{l.overdue ? "Vencido" : LOAN_STATUS[l.status].label}</Badge>
                    {l.handledByName && (
                      <span className="muted block audit">
                        {l.status === "RECHAZADO" ? "Rechazó" : "Aprobó"}: {l.handledByName}
                      </span>
                    )}
                    {l.returnedToName && <span className="muted block audit">Recibió: {l.returnedToName}</span>}
                  </td>
                  <td className="right actions">
                    {l.status === "PENDIENTE" && (
                      <>
                        <button className="btn btn-success btn-sm" onClick={() => setAction({ type: "approve", loan: l })}><Check size={16} /> Aprobar</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setAction({ type: "reject", loan: l })}><X size={16} /> Rechazar</button>
                      </>
                    )}
                    {l.status === "APROBADO" && (
                      <button className="btn btn-primary btn-sm" onClick={() => setAction({ type: "return", loan: l })}><RotateCcw size={16} /> Marcar devuelto</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {action?.type === "approve" && (
        <ConfirmModal
          title="Aprobar préstamo"
          message={"Se prestará " + action.loan.equipmentName + " a " + action.loan.userName + "."}
          confirmLabel="Aprobar"
          busy={busy}
          onConfirm={run}
          onClose={() => setAction(null)}
        />
      )}
      {action?.type === "return" && (
        <ConfirmModal
          title="Registrar devolución"
          message={"Confirma que " + action.loan.userName + " devolvió " + action.loan.equipmentName + " en buen estado."}
          confirmLabel="Registrar devolución"
          busy={busy}
          onConfirm={run}
          onClose={() => setAction(null)}
        />
      )}
      {action?.type === "reject" && (
        <Modal
          title="Rechazar solicitud"
          onClose={() => setAction(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setAction(null)} disabled={busy}>Cancelar</button>
              <button className="btn btn-danger" onClick={run} disabled={busy}>{busy ? "Procesando..." : "Rechazar"}</button>
            </>
          }
        >
          <p className="muted">Puedes dejarle un comentario a {action.loan.userName} para que sepa el motivo.</p>
          <label className="field">
            <span>Comentario (opcional)</span>
            <textarea rows={3} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. El equipo está reservado para una práctica" />
          </label>
        </Modal>
      )}
    </>
  );
}
