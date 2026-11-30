import { useState } from "react";
import { KeyRound, Mail, ShieldCheck, UserRound } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { PASSWORD_HINT, PASSWORD_RULE, ROLES } from "../labels";
import PageHeader from "../components/PageHeader";
import Badge from "../components/Badge";
import PasswordInput from "../components/PasswordInput";
import { useToast } from "../components/Toast";

const ROLE_TEXT = {
  ADMIN: "Gestionas usuarios, laboratorios, equipos y solicitudes.",
  ENCARGADO: "Apruebas préstamos y registras devoluciones.",
  ALUMNO: "Consultas el catálogo y solicitas préstamos.",
};

export default function Profile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const role = ROLES[user.role];
  const [name, setName] = useState(user.name);
  const [nameError, setNameError] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [pwd, setPwd] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwdErrors, setPwdErrors] = useState({});
  const [savingPwd, setSavingPwd] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setNameError("El nombre es obligatorio");
    setNameError("");
    setSavingName(true);
    try {
      const updated = await api("/auth/me", { method: "PUT", body: { name } });
      updateUser(updated);
      toast("Nombre actualizado");
    } catch (err) {
      setNameError(err.message);
    } finally {
      setSavingName(false);
    }
  };

  const setP = (key) => (e) => setPwd({ ...pwd, [key]: e.target.value });

  const savePwd = async (e) => {
    e.preventDefault();
    const next = {};
    if (!pwd.currentPassword) next.currentPassword = "Escribe tu contraseña actual";
    if (!PASSWORD_RULE.test(pwd.newPassword)) next.newPassword = PASSWORD_HINT;
    if (pwd.confirm !== pwd.newPassword) next.confirm = "Las contraseñas no coinciden";
    setPwdErrors(next);
    if (Object.keys(next).length) return;
    setSavingPwd(true);
    try {
      await api("/auth/password", { method: "PATCH", body: { currentPassword: pwd.currentPassword, newPassword: pwd.newPassword } });
      setPwd({ currentPassword: "", newPassword: "", confirm: "" });
      toast("Contraseña actualizada");
    } catch (err) {
      setPwdErrors({ server: err.message });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <>
      <PageHeader title="Mi perfil" subtitle="Tus datos y la seguridad de tu cuenta" />

      <div className="profile-grid">
        <section className="card profile-card">
          <div className="avatar avatar-lg">{user.name.charAt(0).toUpperCase()}</div>
          <h2>{user.name}</h2>
          <Badge tone={role.tone}>{role.label}</Badge>
          <ul className="profile-facts">
            <li><Mail size={18} /> {user.email}</li>
            <li><ShieldCheck size={18} /> {ROLE_TEXT[user.role]}</li>
          </ul>
        </section>

        <div className="profile-forms">
          <form className="card form" onSubmit={saveName} noValidate>
            <h3 className="card-title"><UserRound size={20} /> Datos personales</h3>
            <label className="field">
              <span>Nombre completo</span>
              <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              {nameError && <small className="field-error">{nameError}</small>}
            </label>
            <label className="field">
              <span>Correo</span>
              <input value={user.email} disabled />
              <small className="muted">Solo el administrador puede cambiar tu correo.</small>
            </label>
            <div className="form-actions">
              <button className="btn btn-primary" disabled={savingName || name.trim() === user.name}>{savingName ? "Guardando..." : "Guardar nombre"}</button>
            </div>
          </form>

          <form className="card form" onSubmit={savePwd} noValidate>
            <h3 className="card-title"><KeyRound size={20} /> Cambiar contraseña</h3>
            <label className="field">
              <span>Contraseña actual</span>
              <PasswordInput value={pwd.currentPassword} onChange={setP("currentPassword")} autoComplete="current-password" />
              {pwdErrors.currentPassword && <small className="field-error">{pwdErrors.currentPassword}</small>}
            </label>
            <div className="form-row">
              <label className="field">
                <span>Nueva contraseña</span>
                <PasswordInput value={pwd.newPassword} onChange={setP("newPassword")} autoComplete="new-password" />
                <small className={pwdErrors.newPassword ? "field-error" : "muted"}>{PASSWORD_HINT}</small>
              </label>
              <label className="field">
                <span>Confirmar contraseña</span>
                <PasswordInput value={pwd.confirm} onChange={setP("confirm")} autoComplete="new-password" />
                {pwdErrors.confirm && <small className="field-error">{pwdErrors.confirm}</small>}
              </label>
            </div>
            {pwdErrors.server && <div className="form-error">{pwdErrors.server}</div>}
            <div className="form-actions">
              <button className="btn btn-primary" disabled={savingPwd}>{savingPwd ? "Guardando..." : "Actualizar contraseña"}</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
