import InstallButton from "../components/InstallButton";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, FlaskConical, Lock, Mail, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { homeFor, useAuth } from "../auth";

const DEMO = [
  { label: "Administrador", email: "admin@prestalab.mx", password: "Admin123!" },
  { label: "Encargado", email: "encargado@prestalab.mx", password: "Encargado123!" },
  { label: "Alumno", email: "alumno@prestalab.mx", password: "Alumno123!" },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(email.trim(), password);
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="brand brand-lg">
          <div className="brand-logo">
            <FlaskConical size={28} />
          </div>
          <span>PrestaLab</span>
        </div>
        <h1>Préstamo de equipo de laboratorio, sin papeleo.</h1>
        <ul className="hero-list">
          <li><Sparkles size={20} /> Consulta qué equipo está disponible al momento</li>
          <li><Timer size={20} /> Solicita y da seguimiento a tus préstamos</li>
          <li><ShieldCheck size={20} /> Cada rol ve solo lo que le corresponde</li>
        </ul>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={submit} noValidate>
          <h2>Bienvenido</h2>
          <p className="muted">Inicia sesión con tu cuenta institucional</p>

          <label className="field">
            <span>Correo</span>
            <div className="input-icon">
              <Mail size={18} />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.mx" autoComplete="email" required />
            </div>
          </label>

          <label className="field">
            <span>Contraseña</span>
            <div className="input-icon">
              <Lock size={18} />
              <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" required />
              <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          {error && <div className="form-error">{error}</div>}

          <button className="btn btn-primary btn-block" disabled={busy || !email || !password}>
            {busy ? "Entrando..." : "Iniciar sesión"}
          </button>

          {import.meta.env.VITE_SHOW_DEMO !== "false" && (
            <div className="demo">
              <span className="muted">Cuentas de prueba</span>
              <div className="demo-list">
                {DEMO.map((d) => (
                  <button key={d.email} type="button" className="chip" onClick={() => { setEmail(d.email); setPassword(d.password); }}>
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="login-install"><InstallButton /></div>
        </form>
      </section>
    </div>
  );
}
