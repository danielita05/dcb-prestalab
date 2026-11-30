import { useEffect, useMemo, useState } from "react";
import { MapPin, PackageSearch, Search, Send } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { CATEGORIES, EQUIPMENT_STATUS, addDays, today } from "../labels";
import PageHeader from "../components/PageHeader";
import Loader from "../components/Loader";
import Badge from "../components/Badge";
import CategoryIcon from "../components/CategoryIcon";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import { useToast } from "../components/Toast";

export default function Catalog() {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("TODOS");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [lab, setLab] = useState("");
  const [selected, setSelected] = useState(null);

  const load = () => api("/equipment").then(setItems).catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (category === "TODOS" || i.category === category) &&
        (!onlyAvailable || i.status === "DISPONIBLE") &&
        (!lab || String(i.laboratory?.id) === lab) &&
        (!q || i.name.toLowerCase().includes(q) || i.serial.toLowerCase().includes(q))
    );
  }, [items, query, category, onlyAvailable, lab]);

  const labs = useMemo(() => {
    const map = new Map();
    (items || []).forEach((i) => i.laboratory && map.set(i.laboratory.id, i.laboratory.name));
    return [...map.entries()];
  }, [items]);

  if (!items) return <Loader />;

  return (
    <>
      <PageHeader title="Catálogo de equipos" subtitle="Encuentra el equipo que necesitas y solicítalo en segundos" />

      <div className="toolbar">
        <div className="input-icon search">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre o número de serie" aria-label="Buscar equipo" />
        </div>
        {labs.length > 0 && (
          <select className="select-sm" value={lab} onChange={(e) => setLab(e.target.value)} aria-label="Filtrar por laboratorio">
            <option value="">Todos los laboratorios</option>
            {labs.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        )}
        <label className="switch">
          <input type="checkbox" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} />
          <span>Solo disponibles</span>
        </label>
      </div>

      <div className="chips">
        <button className={"chip" + (category === "TODOS" ? " active" : "")} onClick={() => setCategory("TODOS")}>Todos</button>
        {Object.entries(CATEGORIES).map(([key, meta]) => (
          <button key={key} className={"chip" + (category === key ? " active" : "")} onClick={() => setCategory(key)}>
            <meta.icon size={16} /> {meta.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={PackageSearch} title="No encontramos equipos" text="Prueba con otra búsqueda o quita los filtros." />
      ) : (
        <div className="equipment-grid">
          {filtered.map((item) => {
            const status = EQUIPMENT_STATUS[item.status];
            return (
              <article key={item.id} className="equipment-card">
                <div className="equipment-top">
                  <CategoryIcon category={item.category} size={26} />
                  <Badge tone={status.tone}>{status.label}</Badge>
                </div>
                <h3>{item.name}</h3>
                <span className="serial">{item.serial}</span>
                {item.laboratory && <span className="lab-meta muted"><MapPin size={14} /> {item.laboratory.name}</span>}
                <p className="muted">{item.description || "Sin descripción"}</p>
                {user.role === "ALUMNO" && (
                  <button className="btn btn-primary btn-block" disabled={item.status !== "DISPONIBLE"} onClick={() => setSelected(item)}>
                    <Send size={16} /> {item.status === "DISPONIBLE" ? "Solicitar préstamo" : "No disponible"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {selected && (
        <RequestModal
          item={selected}
          onClose={() => setSelected(null)}
          onDone={() => {
            setSelected(null);
            toast("Solicitud enviada, te avisaremos cuando la revisen");
            load();
          }}
        />
      )}
    </>
  );
}

function RequestModal({ item, onClose, onDone }) {
  const [form, setForm] = useState({ startDate: today(), dueDate: addDays(today(), 3), reason: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const validate = () => {
    const next = {};
    if (form.startDate < today()) next.startDate = "No puede ser una fecha pasada";
    if (form.dueDate < form.startDate) next.dueDate = "Debe ser después del inicio";
    else if (form.dueDate > addDays(form.startDate, 14)) next.dueDate = "Máximo 14 días de préstamo";
    if (!form.reason.trim()) next.reason = "Cuéntanos para qué lo necesitas";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setBusy(true);
    try {
      await api("/loans", { method: "POST", body: { equipmentId: item.id, ...form } });
      onDone();
    } catch (err) {
      setServerError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Solicitar préstamo"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btn btn-primary" form="request-form" disabled={busy}>{busy ? "Enviando..." : "Enviar solicitud"}</button>
        </>
      }
    >
      <div className="selected-item">
        <CategoryIcon category={item.category} />
        <div>
          <strong>{item.name}</strong>
          <span className="serial">{item.serial}</span>
        </div>
      </div>
      <form id="request-form" onSubmit={submit} className="form" noValidate>
        <div className="form-row">
          <label className="field">
            <span>Fecha de inicio</span>
            <input type="date" min={today()} value={form.startDate} onChange={set("startDate")} />
            {errors.startDate && <small className="field-error">{errors.startDate}</small>}
          </label>
          <label className="field">
            <span>Fecha de devolución</span>
            <input type="date" min={form.startDate} value={form.dueDate} onChange={set("dueDate")} />
            {errors.dueDate && <small className="field-error">{errors.dueDate}</small>}
          </label>
        </div>
        <label className="field">
          <span>Motivo</span>
          <textarea rows={3} maxLength={300} value={form.reason} onChange={set("reason")} placeholder="Ej. Práctica de la materia de Redes" />
          {errors.reason && <small className="field-error">{errors.reason}</small>}
        </label>
        {serverError && <div className="form-error">{serverError}</div>}
      </form>
    </Modal>
  );
}
