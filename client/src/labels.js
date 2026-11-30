import { Camera, Cpu, Laptop, Microscope, Projector, Tablet } from "lucide-react";

export const ROLES = {
  ADMIN: { label: "Super Admin", tone: "lavender" },
  ENCARGADO: { label: "Encargado", tone: "sky" },
  ALUMNO: { label: "Alumno", tone: "mint" },
};

export const CATEGORIES = {
  LAPTOP: { label: "Laptop", icon: Laptop, tone: "lavender" },
  PROYECTOR: { label: "Proyector", icon: Projector, tone: "sky" },
  MICROSCOPIO: { label: "Microscopio", icon: Microscope, tone: "mint" },
  CAMARA: { label: "Cámara", icon: Camera, tone: "peach" },
  TABLETA: { label: "Tableta", icon: Tablet, tone: "rose" },
  OTRO: { label: "Otro", icon: Cpu, tone: "lemon" },
};

export const EQUIPMENT_STATUS = {
  DISPONIBLE: { label: "Disponible", tone: "mint" },
  PRESTADO: { label: "Prestado", tone: "sky" },
  MANTENIMIENTO: { label: "Mantenimiento", tone: "lemon" },
};

export const LOAN_STATUS = {
  PENDIENTE: { label: "Pendiente", tone: "peach" },
  APROBADO: { label: "Aprobado", tone: "mint" },
  RECHAZADO: { label: "Rechazado", tone: "rose" },
  DEVUELTO: { label: "Devuelto", tone: "lavender" },
  CANCELADO: { label: "Cancelado", tone: "gray" },
};

export const formatDate = (value) =>
  value
    ? new Date(value.length === 10 ? value + "T00:00:00" : value).toLocaleDateString("es-MX", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export const addDays = (date, days) => {
  const d = new Date(date + "T00:00:00");
  d.setDate(d.getDate() + days);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;
export const PASSWORD_HINT = "De 8 a 64 caracteres, con al menos una letra y un número";
export const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
