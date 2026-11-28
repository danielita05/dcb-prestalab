import { createContext, useContext, useState } from "react";
import { api, session } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(session.user);

  const login = async (email, password) => {
    const data = await api("/auth/login", { method: "POST", body: { email, password } });
    session.save(data.token, data.user);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    session.clear();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const homeFor = (role) => (role === "ALUMNO" ? "/catalogo" : "/inicio");
