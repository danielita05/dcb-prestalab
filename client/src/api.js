const APP = import.meta.env.BASE_URL.replaceAll("/", "") || "prestalab";
const API = import.meta.env.VITE_API_URL || `/${APP}-api`;
const TOKEN_KEY = `${APP}_token`;
const USER_KEY = `${APP}_user`;

export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  user: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  },
  save: (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    if ("caches" in window) caches.delete(`${APP}-api`);
  },
};

export async function api(path, { method = "GET", body } = {}) {
  const token = session.token();
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;

  if (method !== "GET" && !navigator.onLine) {
    throw new Error("Estás sin conexión. Podrás hacer esta acción cuando vuelvas a tener internet.");
  }

  let res;
  try {
    res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error(navigator.onLine ? "No se pudo conectar con el servidor" : "Estás sin conexión, revisa tu internet");
  }

  if (res.status === 401 && path !== "/auth/login") {
    session.clear();
    window.location.href = import.meta.env.BASE_URL + "login";
    throw new Error("Tu sesión expiró");
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) throw new Error(data?.message || "Ocurrió un error, intenta de nuevo");
  return data;
}
