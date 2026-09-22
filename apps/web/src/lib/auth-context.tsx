import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { Role } from "@watergo/contracts";
import { apiClient } from "./api-client";
import { tokenStore } from "./token-store";
import { connectSocket, disconnectSocket } from "./socket";

export interface AuthUser {
  id: string;
  email: string;
  nome: string;
  role: Role;
  status: string;
  fornecedorId?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, senha: string) => Promise<AuthUser>;
  register: (input: { email: string; senha: string; nome: string; telefone: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadMe(): Promise<AuthUser | null> {
    if (!tokenStore.getAccessToken()) return null;
    try {
      const response = await apiClient.get<AuthUser>("/auth/me");
      return response.data;
    } catch {
      tokenStore.clear();
      return null;
    }
  }

  useEffect(() => {
    loadMe()
      .then((loaded) => {
        setUser(loaded);
        if (loaded) connectSocket();
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, senha: string): Promise<AuthUser> {
    const response = await apiClient.post("/auth/login", { email, senha });
    tokenStore.setTokens(response.data.accessToken, response.data.refreshToken);
    const me = await loadMe();
    if (!me) throw new Error("Não foi possível carregar os dados do usuário");
    setUser(me);
    connectSocket();
    return me;
  }

  async function register(input: {
    email: string;
    senha: string;
    nome: string;
    telefone: string;
  }): Promise<AuthUser> {
    const response = await apiClient.post("/auth/register", input);
    tokenStore.setTokens(response.data.accessToken, response.data.refreshToken);
    const me = await loadMe();
    if (!me) throw new Error("Não foi possível carregar os dados do usuário");
    setUser(me);
    connectSocket();
    return me;
  }

  async function logout(): Promise<void> {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // mesmo se a chamada falhar, limpamos a sessão local
    }
    tokenStore.clear();
    disconnectSocket();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
