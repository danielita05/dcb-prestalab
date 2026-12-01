import { useEffect, useMemo, useState } from "react";
import { KeyRound, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { EMAIL_RULE, PASSWORD_HINT, PASSWORD_RULE, ROLES } from "../labels";
import PageHeader from "../components/PageHeader";
import Loader from "../components/Loader";
import Badge from "../components/Badge";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import ConfirmModal from "../components/ConfirmModal";
import PasswordInput from "../components/PasswordInput";
import { useToast } from "../components/Toast";

export default function UsersAdmin() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [editing, setEditing] = useState(null);
  const [resetting, setResetting] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api("/users").then(setUsers).catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!users) return [];
    const q = query.trim().toLowerCase();
    return users.filter((u) => (!roleFilter || u.role === roleFilter) && (!q || u.name.toLowerCase().includes(q) || u.email.includes(q)));
  }, [users, query, roleFilter]);

  const toggleActive = async (u, active) => {
    try {
      await api("/users/" + u.id, { method: "PATCH", body: { active } });
      toast(active ? "Usuario activado" : "Usuario desactivado");
      load();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api("/users/" + deleting.id, { method: "DELETE" });
      toast("Usuario eliminado");
      setDeleting(null);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const saved = (msg) => {
    setEditing(null);
    setResetting(null);
    toast(msg);
    load();
  };

  if (!users) return <Loader />;

  return (
    <>
      <PageHeader
        title="Usuarios"
        subtitle="Crea cuentas, asigna roles y controla quién tiene acceso"
        action={<button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={18} /> Nuevo usuario</button>}
      />

      <div className="role-legend">
        <div><Badge tone="lavender">Super Admin</Badge> Gestiona usuarios, laboratorios, equipos y solicitudes</div>
        <div><Badge tone="sky">Encargado</Badge> Aprueba préstamos y registra devoluciones</div>
        <div><Badge tone="mint">Alumno</Badge> Consulta el catálogo y solicita préstamos</div>
      </div>

      <div className="toolbar">
        <div className="input-icon search">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre o correo" aria-label="Buscar usuario" />
        </div>
        <div className="chips">
          <button className={"chip" + (roleFilter === "" ? " active" : "")} onClick={() => setRoleFilter("")}>Todos</button>
          {Object.entries(ROLES).map(([key, meta]) => (
            <button key={key} className={"chip" + (roleFilter === key ? " active" : "")} onClick={() => setRoleFilter(key)}>{meta.label}</button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="Sin resultados" text="Prueba con otra búsqueda o filtro." />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Acceso</th>
                <th className="right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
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
                    <td data-label="Rol"><Badge tone={ROLES[u.role].tone}>{ROLES[u.role].label}</Badge></td>
                    <td data-label="Acceso">
                      {isMe ? (
                        <Badge tone="mint">Activo</Badge>
                      ) : (
                        <label className="switch">
                          <input type="checkbox" checked={u.active} onChange={(e) => toggleActive(u, e.target.checked)} aria-label={"Acceso de " + u.name} />
                          <span>{u.active ? "Activo" : "Inactivo"}</span>
                        </label>
                      )}
                    </td>
                    <td className="right actions">
                      {!isMe && (
                        <>
                          <button className="icon-btn" onClick={() => setEditing(u)} aria-label={"Editar a " + u.name} title="Editar"><Pencil size={18} /></button>
                          <button className="icon-btn" onClick={() => setResetting(u)} aria-label={"Restablecer contraseña de " + u.name} title="Restablecer contraseña"><KeyRound size={18} /></button>
                          <button className="icon-btn danger" onClick={() => setDeleting(u)} aria-label={"Eliminar a " + u.name} title="Eliminar"><Trash2 size={18} /></button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && <UserForm initial={editing} onClose={() => setEditing(null)} onSaved={saved} />}
      {resetting && <ResetPassword user={resetting} onClose={() => setResetting(null)} onSaved={saved} />}
      {deleting && (
        <ConfirmModal
          title="Eliminar usuario"
          message={"¿Eliminar la cuenta de " + deleting.name + "? Si tiene préstamos registrados no se podrá eliminar, en ese caso desactívala."}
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

function UserForm({ initial, onClose, onSaved }) {
  const isEdit = Boolean(initial.id);
  const [form, setForm] = useState({ name: initial.name || "", email: initial.email || "", password: "", role: initial.role || "ALUMNO" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "El nombre es obligatorio";
    if (!EMAIL_RULE.test(form.email.trim())) next.email = "Escribe un correo válido";
    if (!isEdit && !PASSWORD_RULE.test(form.password)) next.password = PASSWORD_HINT;
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError("");
    try {
      if (isEdit) {
        await api("/users/" + initial.id, { method: "PUT", body: { name: form.name, email: form.email, role: form.role } });
        onSaved("Usuario actualizado");
      } else {
        await api("/users", { method: "POST", body: form });
        onSaved("Usuario creado");
      }
    } catch (err) {
      setServerError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isEdit ? "Editar usuario" : "Nuevo usuario"}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btn btn-primary" form="user-form" disabled={busy}>{busy ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear usuario"}</button>
        </>
      }
    >
      <form id="user-form" className="form" onSubmit={submit} noValidate>
        <label className="field">
          <span>Nombre completo</span>
          <input value={form.name} maxLength={80} onChange={set("name")} placeholder="Ej. Ana López" />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>
        <label className="field">
          <span>Correo</span>
          <input type="email" value={form.email} onChange={set("email")} placeholder="ana@prestalab.mx" />
          {errors.email && <small className="field-error">{errors.email}</small>}
        </label>
        <div className="form-row">
          {!isEdit && (
            <label className="field">
              <span>Contraseña temporal</span>
              <PasswordInput value={form.password} onChange={set("password")} autoComplete="new-password" />
              <small className={errors.password ? "field-error" : "muted"}>{PASSWORD_HINT}</small>
            </label>
          )}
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

function ResetPassword({ user, onClose, onSaved }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!PASSWORD_RULE.test(password)) return setError(PASSWORD_HINT);
    setBusy(true);
    setError("");
    try {
      await api("/users/" + user.id + "/password", { method: "PATCH", body: { password } });
      onSaved("Contraseña restablecida");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Restablecer contraseña"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btn btn-primary" form="reset-form" disabled={busy}>{busy ? "Guardando..." : "Restablecer"}</button>
        </>
      }
    >
      <form id="reset-form" className="form" onSubmit={submit} noValidate>
        <p className="muted">Escribe una contraseña temporal para <strong>{user.name}</strong> y compártela con esa persona. Podrá cambiarla desde Mi perfil.</p>
        <label className="field">
          <span>Nueva contraseña</span>
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          <small className={error ? "field-error" : "muted"}>{error || PASSWORD_HINT}</small>
        </label>
      </form>
    </Modal>
  );
}
