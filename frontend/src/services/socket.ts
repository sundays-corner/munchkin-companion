import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(initData: string): Socket {
  if (!socket || !socket.connected) {
    socket?.disconnect();
    socket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', {
      auth: { initData },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });
  }
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
