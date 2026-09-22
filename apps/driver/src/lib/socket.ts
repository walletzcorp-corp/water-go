import { io, Socket } from "socket.io-client";
import Constants from "expo-constants";
import { tokenStore } from "./token-store";

const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL ??
  (Constants.expoConfig?.extra?.socketUrl as string) ??
  "http://localhost:3000";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      auth: async (cb) => cb({ token: await tokenStore.getAccessToken() }),
    });
  }
  return socket;
}

export async function connectSocket(): Promise<Socket> {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
  return s;
}

export function disconnectSocket(): void {
  socket?.disconnect();
}
