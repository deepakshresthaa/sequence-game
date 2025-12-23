import type { WebSocket } from 'ws';
import type { AnyClientMessage, ClientMessageType } from '../types/messages.js';

/**
 * MessageRouter
 *
 * Routes incoming WebSocket messages to appropriate handlers.
 * Validates message format and dispatches to registered handlers by message type.
 *
 * Based on contracts/websocket-api.md message protocol
 */

export type MessageHandler = (ws: WebSocket, message: AnyClientMessage) => void | Promise<void>;

export class MessageRouter {
  private handlers: Map<ClientMessageType, MessageHandler>;

  constructor() {
    this.handlers = new Map();
  }

  /**
   * Register a handler for a specific message type
   * @param type Message type (e.g., 'create_game', 'join_game')
   * @param handler Handler function to process the message
   */
  register(type: ClientMessageType, handler: MessageHandler): void {
    if (this.handlers.has(type)) {
      console.warn(`Handler for "${type}" already registered, overwriting`);
    }
    this.handlers.set(type, handler);
    console.log(`Registered handler for message type: ${type}`);
  }

  /**
   * Route an incoming message to the appropriate handler
   * @param ws WebSocket connection
   * @param data Raw message data
   */
  async route(ws: WebSocket, data: string): Promise<void> {
    try {
      // Parse JSON message
      const message = this.parseMessage(data);

      // Validate message format
      if (!this.isValidMessage(message)) {
        this.sendError(ws, 'INVALID_MESSAGE_FORMAT', 'Message must have type, payload, and timestamp');
        return;
      }

      // Get handler for message type
      const handler = this.handlers.get(message.type);
      if (!handler) {
        this.sendError(ws, 'UNKNOWN_MESSAGE_TYPE', `No handler registered for message type: ${message.type}`);
        return;
      }

      // Execute handler
      await handler(ws, message);

    } catch (error) {
      console.error('Message routing error:', error);
      this.sendError(ws, 'SERVER_ERROR', 'Failed to process message');
    }
  }

  /**
   * Parse JSON message
   * @private
   */
  private parseMessage(data: string): any {
    try {
      return JSON.parse(data);
    } catch (error) {
      throw new Error('Invalid JSON format');
    }
  }

  /**
   * Validate message has required fields
   * @private
   */
  private isValidMessage(message: any): message is AnyClientMessage {
    return (
      message &&
      typeof message === 'object' &&
      typeof message.type === 'string' &&
      'payload' in message &&
      typeof message.timestamp === 'number'
    );
  }

  /**
   * Send error message to client
   * @private
   */
  private sendError(ws: WebSocket, code: string, message: string): void {
    const errorMessage = {
      type: 'error',
      payload: {
        code,
        message
      },
      timestamp: Date.now()
    };

    try {
      ws.send(JSON.stringify(errorMessage));
    } catch (error) {
      console.error('Failed to send error message:', error);
    }
  }

  /**
   * Get list of registered message types
   * @returns Array of registered message types
   */
  getRegisteredTypes(): ClientMessageType[] {
    return Array.from(this.handlers.keys());
  }

  /**
   * Check if handler is registered for a message type
   * @param type Message type
   * @returns true if handler exists
   */
  hasHandler(type: ClientMessageType): boolean {
    return this.handlers.has(type);
  }

  /**
   * Clear all handlers (for testing)
   */
  clear(): void {
    this.handlers.clear();
  }
}

// Singleton instance
export const messageRouter = new MessageRouter();
