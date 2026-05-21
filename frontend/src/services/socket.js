import { io } from 'socket.io-client';

let socket = null;

export function connectSocket(userId, flatId) {
  if (socket?.connected) return socket;

  socket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
    auth: { userId, flatId },
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function getSocket() {
  return socket;
}
