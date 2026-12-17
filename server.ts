import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  try {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws/collab') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  } catch {
    socket.destroy();
  }
});

app.use(express.json());

// In-memory storage for active rooms & collaboration
interface Collaborator {
  id: string;
  name: string;
  color: string;
  activeDocId?: string;
  ws: WebSocket;
}

interface RoomState {
  stockUpdate?: unknown;
  docUpdate?: unknown;
}

const rooms = new Map<string, Map<string, Collaborator>>();
const roomDocs = new Map<string, RoomState>();

function broadcastRoomUsers(roomId: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  const userList = Array.from(room.values()).map((u) => ({
    id: u.id,
    name: u.name,
    color: u.color,
    activeDocId: u.activeDocId,
  }));

  const msg = JSON.stringify({
    type: 'room_users',
    users: userList,
  });

  room.forEach((client) => {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(msg);
    }
  });
}

function removeFromRoom(roomId: string, userId: string) {
  if (!roomId || !userId || !rooms.has(roomId)) return;
  const room = rooms.get(roomId)!;
  room.delete(userId);
  if (room.size === 0) {
    rooms.delete(roomId);
  } else {
    broadcastRoomUsers(roomId);
  }
}

wss.on('connection', (ws) => {
  let currentRoom = '';
  let currentUserId = '';

  ws.on('message', (messageRaw) => {
    try {
      const data = JSON.parse(messageRaw.toString());
      if (data.type === 'join') {
        const nextRoom = String(data.roomId || 'main').trim() || 'main';
        const nextUserId = String(data.user?.id || Math.random().toString(36).substring(7));

        // Leave previous room if switching rooms
        if (currentRoom && currentRoom !== nextRoom) {
          removeFromRoom(currentRoom, currentUserId);
        }

        const isNewJoin = currentRoom !== nextRoom || currentUserId !== nextUserId;
        currentRoom = nextRoom;
        currentUserId = nextUserId;

        if (!rooms.has(currentRoom)) {
          rooms.set(currentRoom, new Map());
        }
        const room = rooms.get(currentRoom)!;
        room.set(currentUserId, {
          id: currentUserId,
          name: data.user?.name || 'User',
          color: data.user?.color || '#10b981',
          activeDocId: data.activeDocId,
          ws,
        });

        // Send existing room doc state if joining newly
        if (isNewJoin && roomDocs.has(currentRoom)) {
          ws.send(
            JSON.stringify({
              type: 'init_state',
              docState: roomDocs.get(currentRoom),
            })
          );
        }

        broadcastRoomUsers(currentRoom);
      } else if (data.type === 'doc_change') {
        const targetRoom = String(data.roomId || currentRoom);
        if (!targetRoom) return;

        const existingState = roomDocs.get(targetRoom) || {};
        if (data.payload?.type === 'stock_update') {
          existingState.stockUpdate = data.payload;
        } else if (data.payload?.type === 'doc_designer_update') {
          existingState.docUpdate = data.payload;
        }
        roomDocs.set(targetRoom, existingState);

        const room = rooms.get(targetRoom);
        if (room) {
          const msg = JSON.stringify({
            type: 'doc_change',
            payload: data.payload,
            senderId: data.senderId,
            timestamp: Date.now(),
          });
          room.forEach((client) => {
            if (client.id !== data.senderId && client.ws.readyState === WebSocket.OPEN) {
              client.ws.send(msg);
            }
          });
        }
      } else if (data.type === 'cursor_move') {
        const room = rooms.get(data.roomId || currentRoom);
        if (room) {
          const msg = JSON.stringify({
            type: 'cursor_move',
            senderId: data.senderId,
            cursor: data.cursor,
          });
          room.forEach((client) => {
            if (client.id !== data.senderId && client.ws.readyState === WebSocket.OPEN) {
              client.ws.send(msg);
            }
          });
        }
      } else if (data.type === 'chat_msg') {
        const room = rooms.get(data.roomId || currentRoom);
        if (room && data.text) {
          const msg = JSON.stringify({
            type: 'chat_msg',
            senderId: data.senderId,
            senderName: data.senderName,
            color: data.color,
            text: String(data.text),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });
          room.forEach((client) => {
            if (client.ws.readyState === WebSocket.OPEN) {
              client.ws.send(msg);
            }
          });
        }
      }
    } catch (err) {
      console.error('WebSocket error:', err);
    }
  });

  ws.on('close', () => {
    removeFromRoom(currentRoom, currentUserId);
  });
});

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Setup Vite dev middleware or serve static build
const isProduction = process.env.NODE_ENV === 'production';
if (!isProduction) {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      allowedHosts: true,
      hmr: false,
      ws: {
        server,
        path: '/__vite_hmr',
      },
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`DocKhata Server with WebSockets running at http://0.0.0.0:${PORT}`);
});
