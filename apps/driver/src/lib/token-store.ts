import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const ACCESS_KEY = "watergo_access_token";
const REFRESH_KEY = "watergo_refresh_token";

// SecureStore usa o keychain/keystore nativo e não tem implementação real
// na web (é um conceito só de plataforma nativa). Para permitir rodar o
// app via `expo start --web` (preview no navegador), caímos para
// localStorage nesse caso — o app nativo real continua usando o
// SecureStore de verdade.
const webStore = {
  async getItemAsync(key: string): Promise<string | null> {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async setItemAsync(key: string, value: string): Promise<void> {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // ignora falha de storage (ex.: navegação privada)
    }
  },
  async deleteItemAsync(key: string): Promise<void> {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignora
    }
  },
};

const store = Platform.OS === "web" ? webStore : SecureStore;

export const tokenStore = {
  async getAccessToken(): Promise<string | null> {
    return store.getItemAsync(ACCESS_KEY);
  },
  async getRefreshToken(): Promise<string | null> {
    return store.getItemAsync(REFRESH_KEY);
  },
  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await store.setItemAsync(ACCESS_KEY, accessToken);
    await store.setItemAsync(REFRESH_KEY, refreshToken);
  },
  async clear(): Promise<void> {
    await store.deleteItemAsync(ACCESS_KEY);
    await store.deleteItemAsync(REFRESH_KEY);
  },
};
