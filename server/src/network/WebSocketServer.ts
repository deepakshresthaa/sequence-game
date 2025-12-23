import { WebSocketServer as WSServer, WebSocket } from 'ws';
import type { Server as HTTPServer } from 'node:http';

/**
 * WebSocketServer Setup
 *
 * Configures and initializes the WebSocket server using the `ws` library.
 * Based on research.md: ws library chosen for minimal size (15KB) and standards compliance.
 *
 * Configuration:
 * - Port: 3000 (development), configurable via environment
 * - Protocol: Standard WebSocket (RFC 6455)
 * - No custom protocol layer (unlike Socket.IO)
 */

export interface WebSocketServerOptions {
  port?: number;
  server?: HTTPServer;
  verifyClient?: (info: { origin: string; req: any }) => boolean;
}

export class GameWebSocketServer {
  private wss: WSServer;
  private port: number;

  constructor(options: WebSocketServerOptions = {}) {
    this.port = options.port || parseInt(process.env.PORT || '3000', 10);

    const wsOptions: any = {
      port: this.port,
      // Development: allow all origins
      // Production: should restrict to specific origins
      verifyClient: options.verifyClient || ((_info: any) => true)
    };

    // If HTTP server provided, attach to it instead of creating new port
    if (options.server) {
      delete wsOptions.port;
      wsOptions.server = options.server;
    }

    this.wss = new WSServer(wsOptions);

    console.log(`WebSocket server initialized on port ${this.port}`);
  }

  /**
   * Register connection handler
   * @param handler Callback function when client connects
   */
  onConnection(handler: (ws: WebSocket, request: any) => void): void {
    this.wss.on('connection', handler);
  }

  /**
   * Register error handler
   * @param handler Callback function on error
   */
  onError(handler: (error: Error) => void): void {
    this.wss.on('error', handler);
  }

  /**
   * Broadcast message to all connected clients
   * @param message Message to send
   * @param exclude Optional WebSocket to exclude from broadcast
   */
  broadcast(message: string, exclude?: WebSocket): void {
    this.wss.clients.forEach((client) => {
      if (client !== exclude && client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  /**
   * Get all connected clients
   * @returns Set of WebSocket connections
   */
  getClients(): Set<WebSocket> {
    return this.wss.clients;
  }

  /**
   * Get number of connected clients
   * @returns Number of active connections
   */
  getClientCount(): number {
    return this.wss.clients.size;
  }

  /**
   * Close the WebSocket server
   * @param callback Optional callback when closed
   */
  close(callback?: (err?: Error) => void): void {
    this.wss.close(callback);
    console.log('WebSocket server closed');
  }

  /**
   * Get the underlying WebSocketServer instance (for advanced usage)
   */
  getServer(): WSServer {
    return this.wss;
  }
}
