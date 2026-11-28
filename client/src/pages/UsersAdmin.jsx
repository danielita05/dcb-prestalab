import { useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { ROLES } from "../labels";
import PageHeader from "../components/PageHeader";
import Loader from "../components/Loader";
import Badge from "../components/Badge";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import { useToast } from "../components/Toast";

export default function UsersAdmin() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [creating, setCreating] = useState(false);

  const load = () => api("/users").then(setUsers).catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
  }, []);

  const update = async (u, body, message) => {
    try {
      await api("/users/" + u.id, { method: "PATCH", body });
      toast(message);
      load();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  if (!users) return <Loader />;

  return (
    <>
      <PageHeader
        title="Usuarios"
        subtitle="Asigna roles y controla quién tiene acceso"
        action={<button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={18} /> Nuevo usuario</button>}
      />

      <div className="role-legend">
        <div><Badge tone="lavender">Administrador</Badge> Gestiona usuarios, equipos y solicitudes</div>
        <div><Badge tone="sky">Encargado</Badge> Aprueba préstamos y registra devoluciones</div>
        <div><Badge tone="mint">Alumno</Badge> Consulta el catálogo y solicita préstamos</div>
      </div>

      {users.length === 0 ? (
        <EmptyState icon={Users} title="Sin usuarios" text="Crea el primer usuario." />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Estado</th>
                <th className="right">Acceso</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isMe = u.id === me.id;
                return (
                  <tr key={u.id} className={u.active ? "" : "inactive"}>
                    <td data-label="Usuario">
                      <div className="cell-item">
                        <div className="avatar avatar-sm">{u.name.charAt(0).toUpperCase()}</div>
                        <div>
                          <strong>{u.name} {isMe && <span className="muted">(tú)</span>}</strong>
                          <span className="muted block">{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Rol">
                      {isMe ? (
                        <Badge tone={ROLES[u.role].tone}>{ROLES[u.role].label}</Badge>
                      ) : (
                        <select className="select-sm" value={u.role} onChange={(e) => update(u, { role: e.target.value }, "Rol actualizado")} aria-label={"Rol de " + u.name}>
                          {Object.entries(ROLES).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
                        </select>
                      )}
                    </td>
                    <td data-label="Estado"><Badge tone={u.active ? "mint" : "gray"}>{u.active ? "Activo" : "Desactivado"}</Badge></td>
                    <td className="right">
                      {!isMe && (
                        <label className="switch">
                          <input type="checkbox" checked={u.active} onChange={(e) => update(u, { active: e.target.checked }, e.target.checked ? "Usuario activado" : "Usuario desactivado")} />
                          <span>{u.active ? "Activo" : "Inactivo"}</span>
                        </label>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <UserForm
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            toast("Usuario creado");
            load();
          }}
        />
      )}
    </>
  );
}

function UserForm({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "ALUMNO" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "El nombre es obligatorio";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Escribe un correo válido";
    if (form.password.length < 8) next.password = "Mínimo 8 caracteres";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError("");
    try {
      await api("/users", { method: "POST", body: form });
      onSaved();
    } catch (err) {
      setServerError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Nuevo usuario"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btn btn-primary" form="user-form" disabled={busy}>{busy ? "Creando..." : "Crear usuario"}</button>
        </>
      }
    >
      <form id="user-form" className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Nombre completo</span>
          <input value={form.name} onChange={set("name")} placeholder="Ej. Ana López" />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>
        <label className="field">
          <span>Correo</span>
          <input type="email" value={form.email} onChange={set("email")} placeholder="ana@prestalab.mx" />
          {errors.email && <small className="field-error">{errors.email}</small>}
        </label>
        <div className="form-row">
          <label className="field">
            <span>Contraseña temporal</span>
            <input type="password" value={form.password} onChange={set("password")} placeholder="Mínimo 8 caracteres" />
            {errors.password && <small className="field-error">{errors.password}</small>}
          </label>
          <label className="field">
            <span>Rol</span>
            <select value={form.role} onChange={set("role")}>
              {Object.entries(ROLES).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
            </select>
          </label>
        </div>
        {serverError && <div className="form-error">{serverError}</div>}
      </form>
    </Modal>
  );
}
