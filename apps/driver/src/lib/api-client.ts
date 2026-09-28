import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";
import type { AuthTokensDto } from "@watergo/contracts";
import { tokenStore } from "./token-store";
import { resolveApiUrl } from "./resolve-api-url";

const configuredUrl =
  process.env.EXPO_PUBLIC_API_URL ?? (Constants.expoConfig?.extra?.apiUrl as string) ?? "http://localhost:3000";

// No preview web (`expo start --web`), o app é servido pela mesma máquina
// que roda a API. Usar o host configurado (ex.: IP de rede, necessário
// para testar em um device físico via Expo Go) pode não ser alcançável a
// partir do navegador que abriu o preview (ex.: sandboxes que só roteiam
// para localhost). Nesse caso, deriva o host da própria URL da página.
const API_URL = Platform.OS === "web" ? resolveApiUrl(configuredUrl) : configuredUrl;

export const apiClient = axios.create({
  baseURL: `${API_URL}/api/v1`,
});

apiClient.interceptors.request.use(async (config) => {
  const token = await tokenStore.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await tokenStore.getRefreshToken();
  if (!refreshToken) return null;
  try {
    const response = await axios.post<AuthTokensDto>(`${API_URL}/api/v1/auth/refresh`, { refreshToken });
    await tokenStore.setTokens(response.data.accessToken, response.data.refreshToken);
    return response.data.accessToken;
  } catch {
    await tokenStore.clear();
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newToken = await refreshPromise;
      if (newToken) {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      }
    }

    return Promise.reject(error);
  },
);

export function apiErrorMessage(error: unknown, fallback = "Ocorreu um erro. Tente novamente."): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.message === "Network Error") {
      return "Não foi possível conectar ao servidor. Verifique sua internet.";
    }
    const message = (error.response?.data as { message?: string | string[] })?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string") return message;
  }
  return fallback;
}

export function apiFileUrl(path: string): string {
  return `${API_URL}${path}`;
}
