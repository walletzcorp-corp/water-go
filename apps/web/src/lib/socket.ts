import { io, Socket } from "socket.io-client";
import { tokenStore } from "./token-store";

// Vazio: mesmo domínio da página. Atrás de um subcaminho, o Socket.IO precisa do
// caminho completo (ex.: /water-go/socket.io), não só do endereço.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined;
const SOCKET_PATH = import.meta.env.VITE_SOCKET_PATH || "/socket.io";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const options = {
      path: SOCKET_PATH,
      autoConnect: false,
      auth: (cb: (data: object) => void) => cb({ token: tokenStore.getAccessToken() }),
    };
    socket = SOCKET_URL ? io(SOCKET_URL, options) : io(options);
  }
  return socket;
}

export function connectSocket(): Socket {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
  return s;
}

export function disconnectSocket(): void {
  socket?.disconnect();
}
