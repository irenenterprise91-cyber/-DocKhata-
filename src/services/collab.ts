import { RoomCollaborator, RoomChatMessage } from '../types';

export class CollaborationService {
  private ws: WebSocket | null = null;
  private currentRoom = '';
  private user: RoomCollaborator;
  private reconnectTimer: number | null = null;
  private isDestroyed = false;

  public onUsersChange?: (users: RoomCollaborator[]) => void;
  public onDocChange?: (payload: unknown, senderId: string) => void;
  public onStateInit?: (docState: { stockUpdate?: any; docUpdate?: any }) => void;
  public onCursorChange?: (senderId: string, cursor: { x: number; y: number; section?: string }) => void;
  public onChatMessage?: (msg: RoomChatMessage) => void;
  public onConnectionChange?: (status: 'connected' | 'connecting' | 'disconnected') => void;

  constructor() {
    const randomId = Math.random().toString(36).substring(2, 9);
    const colors = ['#10b981', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const savedName = localStorage.getItem('collab_username') || `ব্যবহারকারী-${randomId.substring(0, 3)}`;
    this.user = {
      id: randomId,
      name: savedName,
      color: randomColor,
    };
  }

  public getUser(): RoomCollaborator {
    return this.user;
  }

  public setUserName(name: string) {
    this.user.name = name;
    localStorage.setItem('collab_username', name);
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.currentRoom) {
      this.sendJoin();
    }
  }

  public joinRoom(roomId: string, activeDocId?: string) {
    this.isDestroyed = false;
    this.currentRoom = roomId.trim() || 'main';
    if (activeDocId !== undefined) {
      this.user.activeDocId = activeDocId;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendJoin();
    } else {
      this.connect();
    }
  }

  public leaveRoom() {
    this.currentRoom = '';
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.close();
      this.ws = null;
    }
  }

  private sendJoin() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.currentRoom) {
      this.ws.send(
        JSON.stringify({
          type: 'join',
          roomId: this.currentRoom,
          user: this.user,
          activeDocId: this.user.activeDocId,
        })
      );
    }
  }

  private connect() {
    if (this.isDestroyed || !this.currentRoom) return;

    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }

    this.onConnectionChange?.('connecting');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/collab`;

    try {
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      socket.onopen = () => {
        if (this.ws !== socket) return;
        this.onConnectionChange?.('connected');
        if (this.reconnectTimer) {
          window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        this.sendJoin();
      };

      socket.onmessage = (event) => {
        if (this.ws !== socket) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'init_state') {
            this.onStateInit?.(data.docState);
          } else if (data.type === 'room_users') {
            this.onUsersChange?.(data.users || []);
          } else if (data.type === 'doc_change') {
            this.onDocChange?.(data.payload, data.senderId);
          } else if (data.type === 'cursor_move') {
            this.onCursorChange?.(data.senderId, data.cursor);
          } else if (data.type === 'chat_msg') {
            this.onChatMessage?.(data);
          }
        } catch (e) {
          console.error('Error handling WS message:', e);
        }
      };

      socket.onclose = () => {
        if (this.ws !== socket) return;
        this.onConnectionChange?.('disconnected');
        this.scheduleReconnect();
      };

      socket.onerror = () => {
        if (this.ws !== socket) return;
        this.onConnectionChange?.('disconnected');
      };
    } catch {
      this.onConnectionChange?.('disconnected');
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.isDestroyed || !this.currentRoom || this.reconnectTimer) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 3000);
  }

  public sendDocChange(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.currentRoom) {
      this.ws.send(
        JSON.stringify({
          type: 'doc_change',
          roomId: this.currentRoom,
          senderId: this.user.id,
          payload,
        })
      );
    }
  }

  public sendCursor(cursor: { x: number; y: number; section?: string }) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.currentRoom) {
      this.ws.send(
        JSON.stringify({
          type: 'cursor_move',
          roomId: this.currentRoom,
          senderId: this.user.id,
          cursor,
        })
      );
    }
  }

  public sendChat(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.currentRoom && text.trim()) {
      this.ws.send(
        JSON.stringify({
          type: 'chat_msg',
          roomId: this.currentRoom,
          senderId: this.user.id,
          senderName: this.user.name,
          color: this.user.color,
          text: text.trim(),
        })
      );
    }
  }

  public destroy() {
    this.isDestroyed = true;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.leaveRoom();
  }
}

export const collabService = new CollaborationService();
