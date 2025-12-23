import type { WebSocket } from 'ws';
import type { PlayerConnection } from '../game/PlayerConnection.js';

/**
 * ConnectionManager
 *
 * Manages WebSocket client lifecycle:
 * - Connection establishment
 * - Disconnection handling
 * - Heartbeat monitoring
 * - Connection mapping (WebSocket ↔ PlayerConnection)
 *
 * Based on data-model.md and contracts/websocket-api.md
 */

export class ConnectionManager {
  private connections: Map<WebSocket, PlayerConnection>;
  private tokenToWebSocket: Map<string, WebSocket>; // sessionToken → WebSocket

  constructor() {
    this.connections = new Map();
    this.tokenToWebSocket = new Map();
  }

  /**
   * Register a new connection
   * @param ws WebSocket connection
   * @param player PlayerConnection metadata
   */
  register(ws: WebSocket, player: PlayerConnection): void {
    this.connections.set(ws, player);
    this.tokenToWebSocket.set(player.sessionToken, ws);

    console.log(`Connection registered: ${player.playerName} (${player.sessionToken})`);
  }

  /**
   * Unregister a connection
   * @param ws WebSocket connection
   * @returns PlayerConnection that was unregistered, or undefined
   */
  unregister(ws: WebSocket): PlayerConnection | undefined {
    const player = this.connections.get(ws);
    if (!player) return undefined;

    this.connections.delete(ws);
    this.tokenToWebSocket.delete(player.sessionToken);

    console.log(`Connection unregistered: ${player.playerName} (${player.sessionToken})`);
    return player;
  }

  /**
   * Get PlayerConnection by WebSocket
   * @param ws WebSocket connection
   * @returns PlayerConnection or undefined
   */
  getPlayer(ws: WebSocket): PlayerConnection | undefined {
    return this.connections.get(ws);
  }

  /**
   * Get WebSocket by session token
   * @param sessionToken Player's session token
   * @returns WebSocket or undefined
   */
  getWebSocket(sessionToken: string): WebSocket | undefined {
    return this.tokenToWebSocket.get(sessionToken);
  }

  /**
   * Update PlayerConnection metadata
   * @param ws WebSocket connection
   * @param player Updated PlayerConnection
   */
  update(ws: WebSocket, player: PlayerConnection): void {
    this.connections.set(ws, player);
  }

  /**
   * Check if WebSocket is registered
   * @param ws WebSocket connection
   * @returns true if registered
   */
  has(ws: WebSocket): boolean {
    return this.connections.has(ws);
  }

  /**
   * Get all active connections
   * @returns Array of [WebSocket, PlayerConnection] pairs
   */
  getAll(): Array<[WebSocket, PlayerConnection]> {
    return Array.from(this.connections.entries());
  }

  /**
   * Get total connection count
   * @returns Number of active connections
   */
  count(): number {
    return this.connections.size;
  }

  /**
   * Setup WebSocket event handlers for a connection
   * @param ws WebSocket connection
   * @param handlers Event handler callbacks
   */
  setupHandlers(
    ws: WebSocket,
    handlers: {
      onMessage?: (ws: WebSocket, data: string) => void;
      onClose?: (ws: WebSocket) => void;
      onError?: (ws: WebSocket, error: Error) => void;
    }
  ): void {
    if (handlers.onMessage) {
      ws.on('message', (data: Buffer) => {
        const message = data.toString();
        handlers.onMessage!(ws, message);
      });
    }

    if (handlers.onClose) {
      ws.on('close', () => {
        handlers.onClose!(ws);
      });
    }

    if (handlers.onError) {
      ws.on('error', (error: Error) => {
        handlers.onError!(ws, error);
      });
    }
  }

  /**
   * Send message to a specific player
   * @param sessionToken Player's session token
   * @param message JSON string message
   * @returns true if sent, false if player not found
   */
  sendToPlayer(sessionToken: string, message: string): boolean {
    const ws = this.tokenToWebSocket.get(sessionToken);
    if (!ws) return false;

    try {
      ws.send(message);
      return true;
    } catch (error) {
      console.error(`Failed to send message to ${sessionToken}:`, error);
      return false;
    }
  }

  /**
   * Clear all connections (for testing)
   */
  clear(): void {
    this.connections.clear();
    this.tokenToWebSocket.clear();
  }
}

// Singleton instance
export const connectionManager = new ConnectionManager();
