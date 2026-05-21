let ioInstance = null;

export function initSocket(io) {
  ioInstance = io;

  io.on('connection', (socket) => {
    const userId = socket.handshake.auth?.userId;
    const flatId = socket.handshake.auth?.flatId;

    if (userId) socket.join(`user:${userId}`);
    if (flatId) socket.join(`flat:${flatId}`);
    socket.join('society:all');

    socket.on('disconnect', () => {});
  });
}

export function emitToUser(userId, event, data) {
  ioInstance?.to(`user:${userId}`).emit(event, data);
}

export function emitToFlat(flatId, event, data) {
  ioInstance?.to(`flat:${flatId}`).emit(event, data);
}

export function emitToAll(event, data) {
  ioInstance?.to('society:all').emit(event, data);
}

export function getIO() {
  return ioInstance;
}
