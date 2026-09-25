import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { Role } from "@watergo/contracts";
import { apiClient } from "./api-client";
import { tokenStore } from "./token-store";
import { connectSocket, disconnectSocket } from "./socket";
import { registerForPushNotifications } from "./notifications";

export interface ClienteUser {
  id: string;
  email: string;
  nome: string;
  role: Role;
  status: string;
}

interface AuthContextValue {
  user: ClienteUser | null;
  loading: boolean;
  login: (email: string, senha: string) => Promise<void>;
  register: (payload: { email: string; senha: string; nome: string; telefone: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClienteUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadMe(): Promise<ClienteUser | null> {
    const token = await tokenStore.getAccessToken();
    if (!token) return null;
    try {
      const response = await apiClient.get<ClienteUser>("/auth/me");
      return response.data;
    } catch {
      await tokenStore.clear();
      return null;
    }
  }

  useEffect(() => {
    loadMe()
      .then((loaded) => {
        setUser(loaded);
        if (loaded) {
          connectSocket();
          registerForPushNotifications();
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function afterAuthenticated(me: ClienteUser) {
    if (me.role !== Role.CLIENTE) {
      await tokenStore.clear();
      throw new Error("Este aplicativo é exclusivo para clientes");
    }
    setUser(me);
    await connectSocket();
    registerForPushNotifications();
  }

  async function login(email: string, senha: string): Promise<void> {
    const response = await apiClient.post("/auth/login", { email, senha });
    await tokenStore.setTokens(response.data.accessToken, response.data.refreshToken);
    const me = await loadMe();
    if (!me) {
      throw new Error("Não foi possível carregar os dados do usuário");
    }
    await afterAuthenticated(me);
  }

  async function register(payload: {
    email: string;
    senha: string;
    nome: string;
    telefone: string;
  }): Promise<void> {
    const response = await apiClient.post("/auth/register", payload);
    await tokenStore.setTokens(response.data.accessToken, response.data.refreshToken);
    const me = await loadMe();
    if (!me) {
      throw new Error("Não foi possível carregar os dados do usuário");
    }
    await afterAuthenticated(me);
  }

  async function logout(): Promise<void> {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // sessão local é limpa mesmo se a chamada falhar
    }
    await tokenStore.clear();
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
