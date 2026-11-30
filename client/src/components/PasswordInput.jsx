import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

export default function PasswordInput({ value, onChange, autoComplete, placeholder = "••••••••" }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-icon">
      <Lock size={18} />
      <input type={show ? "text" : "password"} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete} maxLength={64} />
      <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}
