import { useEffect, useState } from "react";
import { Building2, MapPin, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../api";
import PageHeader from "../components/PageHeader";
import Loader from "../components/Loader";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import ConfirmModal from "../components/ConfirmModal";
import { useToast } from "../components/Toast";

const TONES = ["lavender", "mint", "peach", "sky", "rose", "lemon"];

export default function LabsAdmin() {
  const toast = useToast();
  const [labs, setLabs] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api("/laboratories").then(setLabs).catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
  }, []);

  const remove = async () => {
    setBusy(true);
    try {
      await api("/laboratories/" + deleting.id, { method: "DELETE" });
      toast("Laboratorio eliminado");
      setDeleting(null);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  if (!labs) return <Loader />;

  return (
    <>
      <PageHeader
        title="Laboratorios"
        subtitle="Espacios donde se resguarda el equipo"
        action={<button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={18} /> Nuevo laboratorio</button>}
      />

      {labs.length === 0 ? (
        <EmptyState icon={Building2} title="Aún no hay laboratorios" text="Registra el primero para poder asignarle equipos." />
      ) : (
        <div className="lab-grid">
          {labs.map((lab, i) => (
            <article key={lab.id} className="card lab-card">
              <div className={"lab-icon tone-" + TONES[i % TONES.length]}><Building2 size={22} /></div>
              <div className="lab-body">
                <h3>{lab.name}</h3>
                <p className="muted lab-meta"><MapPin size={15} /> {lab.location}</p>
                {lab.description && <p className="muted clamp">{lab.description}</p>}
                <p className="lab-meta"><Package size={15} /> {lab.equipmentCount} {lab.equipmentCount === 1 ? "equipo" : "equipos"}</p>
              </div>
              <div className="lab-actions">
                <button className="icon-btn" onClick={() => setEditing(lab)} aria-label={"Editar " + lab.name} title="Editar"><Pencil size={18} /></button>
                <button className="icon-btn danger" onClick={() => setDeleting(lab)} aria-label={"Eliminar " + lab.name} title="Eliminar"><Trash2 size={18} /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <LabForm
          initial={editing}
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
          title="Eliminar laboratorio"
          message={"¿Eliminar " + deleting.name + "? Solo se puede si no tiene equipos asignados."}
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

function LabForm({ initial, onClose, onSaved }) {
  const isEdit = Boolean(initial.id);
  const [form, setForm] = useState({ name: initial.name || "", location: initial.location || "", description: initial.description || "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "El nombre es obligatorio";
    if (!form.location.trim()) next.location = "La ubicación es obligatoria";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError("");
    try {
      await api(isEdit ? "/laboratories/" + initial.id : "/laboratories", { method: isEdit ? "PUT" : "POST", body: form });
      onSaved(isEdit ? "Laboratorio actualizado" : "Laboratorio agregado");
    } catch (err) {
      setServerError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isEdit ? "Editar laboratorio" : "Nuevo laboratorio"}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btn btn-primary" form="lab-form" disabled={busy}>{busy ? "Guardando..." : "Guardar"}</button>
        </>
      }
    >
      <form id="lab-form" className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Nombre</span>
          <input value={form.name} maxLength={80} onChange={set("name")} placeholder="Ej. Laboratorio de Química" />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>
        <label className="field">
          <span>Ubicación</span>
          <input value={form.location} maxLength={120} onChange={set("location")} placeholder="Ej. Edificio A, salón 102" />
          {errors.location && <small className="field-error">{errors.location}</small>}
        </label>
        <label className="field">
          <span>Descripción</span>
          <textarea rows={3} maxLength={300} value={form.description} onChange={set("description")} placeholder="Qué tipo de equipo se guarda aquí" />
        </label>
        {serverError && <div className="form-error">{serverError}</div>}
      </form>
    </Modal>
  );
}
