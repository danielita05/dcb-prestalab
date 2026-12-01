import { useEffect, useState } from "react";
import { Package, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../api";
import { CATEGORIES, EQUIPMENT_STATUS } from "../labels";
import PageHeader from "../components/PageHeader";
import Loader from "../components/Loader";
import Badge from "../components/Badge";
import CategoryIcon from "../components/CategoryIcon";
import EmptyState from "../components/EmptyState";
import ConfirmModal from "../components/ConfirmModal";
import Modal from "../components/Modal";
import { useToast } from "../components/Toast";

const EMPTY = { name: "", category: "LAPTOP", serial: "", description: "", status: "DISPONIBLE", laboratoryId: "" };

export default function EquipmentAdmin() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [labs, setLabs] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api("/equipment").then(setItems).catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
    api("/laboratories").then(setLabs).catch(() => setLabs([]));
  }, []);

  const remove = async () => {
    setBusy(true);
    try {
      await api("/equipment/" + deleting.id, { method: "DELETE" });
      toast("Equipo eliminado");
      setDeleting(null);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (!items) return <Loader />;

  return (
    <>
      <PageHeader
        title="Equipos"
        subtitle="Administra el inventario del laboratorio"
        action={<button className="btn btn-primary" onClick={() => setEditing(EMPTY)}><Plus size={18} /> Nuevo equipo</button>}
      />

      {items.length === 0 ? (
        <EmptyState icon={Package} title="Aún no hay equipos" text="Agrega el primer equipo para que los alumnos puedan solicitarlo." />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>Equipo</th>
                <th>Categoría</th>
                <th>Serie</th>
                <th>Laboratorio</th>
                <th>Estado</th>
                <th className="right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td data-label="Equipo">
                    <div className="cell-item">
                      <CategoryIcon category={item.category} size={18} />
                      <div>
                        <strong>{item.name}</strong>
                        <span className="muted block clamp">{item.description}</span>
                      </div>
                    </div>
                  </td>
                  <td data-label="Categoría">{CATEGORIES[item.category].label}</td>
                  <td data-label="Serie"><span className="serial">{item.serial}</span></td>
                  <td data-label="Laboratorio">{item.laboratory ? item.laboratory.name : <span className="muted">Sin asignar</span>}</td>
                  <td data-label="Estado"><Badge tone={EQUIPMENT_STATUS[item.status].tone}>{EQUIPMENT_STATUS[item.status].label}</Badge></td>
                  <td className="right actions">
                    <button className="icon-btn" onClick={() => setEditing(item)} aria-label="Editar" title="Editar"><Pencil size={18} /></button>
                    <button className="icon-btn danger" onClick={() => setDeleting(item)} aria-label="Eliminar" title="Eliminar"><Trash2 size={18} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EquipmentForm
          initial={editing}
          labs={labs}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null);
            toast(msg);
            load();
          }}
        />
      )}

      {deleting && (
        <ConfirmModal
          title="Eliminar equipo"
          message={"¿Eliminar " + deleting.name + "? Esta acción no se puede deshacer."}
          confirmLabel="Eliminar"
          danger
          busy={busy}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

function EquipmentForm({ initial, labs, onClose, onSaved }) {
  const isEdit = Boolean(initial.id);
  const [form, setForm] = useState({ ...EMPTY, ...initial, description: initial.description || "", laboratoryId: initial.laboratory ? String(initial.laboratory.id) : "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "El nombre es obligatorio";
    if (!form.serial.trim()) next.serial = "El número de serie es obligatorio";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError("");
    try {
      const body = { name: form.name, category: form.category, serial: form.serial, description: form.description, status: form.status, laboratoryId: form.laboratoryId ? Number(form.laboratoryId) : null };
      await api(isEdit ? "/equipment/" + initial.id : "/equipment", { method: isEdit ? "PUT" : "POST", body });
      onSaved(isEdit ? "Equipo actualizado" : "Equipo agregado");
    } catch (err) {
      setServerError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isEdit ? "Editar equipo" : "Nuevo equipo"}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btn btn-primary" form="equipment-form" disabled={busy}>{busy ? "Guardando..." : "Guardar"}</button>
        </>
      }
    >
      <form id="equipment-form" className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Nombre</span>
          <input value={form.name} maxLength={120} onChange={set("name")} placeholder="Ej. Laptop HP ProBook" />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>
        <div className="form-row">
          <label className="field">
            <span>Categoría</span>
            <select value={form.category} onChange={set("category")}>
              {Object.entries(CATEGORIES).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Número de serie</span>
            <input value={form.serial} onChange={set("serial")} placeholder="Ej. LAP-003" />
            {errors.serial && <small className="field-error">{errors.serial}</small>}
          </label>
        </div>
        <div className="form-row">
        <label className="field">
          <span>Laboratorio</span>
          <select value={form.laboratoryId} onChange={set("laboratoryId")}>
            <option value="">Sin asignar</option>
            {labs.map((lab) => <option key={lab.id} value={lab.id}>{lab.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Estado</span>
          <select value={form.status} onChange={set("status")} disabled={form.status === "PRESTADO"}>
            <option value="DISPONIBLE">Disponible</option>
            <option value="MANTENIMIENTO">Mantenimiento</option>
            {form.status === "PRESTADO" && <option value="PRESTADO">Prestado</option>}
          </select>
          {form.status === "PRESTADO" && <small className="muted">El estado cambia solo cuando se registre la devolución.</small>}
        </label>
        </div>
        <label className="field">
          <span>Descripción</span>
          <textarea rows={3} maxLength={500} value={form.description} onChange={set("description")} placeholder="Características, accesorios incluidos..." />
        </label>
        {serverError && <div className="form-error">{serverError}</div>}
      </form>
    </Modal>
  );
}
