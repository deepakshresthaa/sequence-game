/**
 * WebSocketClient
 *
 * Thin wrapper around native browser WebSocket API.
 * Handles connection, reconnection, and message sending.
 *
 * Based on quickstart.md: Frontend connects to ws://localhost:3000
 */

export type WebSocketEventHandler = (data: any) => void;

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // ms
  private messageHandlers: Set<WebSocketEventHandler> = new Set();
  private openHandlers: Set<() => void> = new Set();
  private closeHandlers: Set<() => void> = new Set();
  private errorHandlers: Set<(error: Event) => void> = new Set();

  constructor(url?: string) {
    // Default to localhost in development
    this.url = url || import.meta.env.VITE_WS_URL || 'ws://localhost:3000';
  }

  /**
   * Connect to WebSocket server
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log(`WebSocket connected to ${this.url}`);
          this.reconnectAttempts = 0;
          this.openHandlers.forEach(handler => handler());
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            this.messageHandlers.forEach(handler => handler(data));
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };

        this.ws.onclose = () => {
          console.log('WebSocket connection closed');
          this.closeHandlers.forEach(handler => handler());
          this.attemptReconnect();
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.errorHandlers.forEach(handler => handler(error));
          reject(error);
        };

      } catch (error) {
        console.error('Failed to create WebSocket:', error);
        reject(error);
      }
    });
  }

  /**
   * Attempt to reconnect after disconnection
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * this.reconnectAttempts;

    console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    setTimeout(() => {
      this.connect().catch((error) => {
        console.error('Reconnection failed:', error);
      });
    }, delay);
  }

  /**
   * Send message to server
   * @param message Message object (will be JSON stringified)
   */
  send(message: any): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket is not connected');
    }

    this.ws.send(JSON.stringify(message));
  }

  /**
   * Register message handler
   * @param handler Function to handle incoming messages
   */
  onMessage(handler: WebSocketEventHandler): void {
    this.messageHandlers.add(handler);
  }

  /**
   * Remove message handler
   * @param handler Function to remove
   */
  offMessage(handler: WebSocketEventHandler): void {
    this.messageHandlers.delete(handler);
  }

  /**
   * Register open handler
   * @param handler Function to call when connection opens
   */
  onOpen(handler: () => void): void {
    this.openHandlers.add(handler);
  }

  /**
   * Register close handler
   * @param handler Function to call when connection closes
   */
  onClose(handler: () => void): void {
    this.closeHandlers.add(handler);
  }

  /**
   * Register error handler
   * @param handler Function to call on error
   */
  onError(handler: (error: Event) => void): void {
    this.errorHandlers.add(handler);
  }

  /**
   * Close WebSocket connection
   */
  close(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * Check if WebSocket is connected
   */
  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  /**
   * Get connection state
   */
  getReadyState(): number | null {
    return this.ws?.readyState || null;
  }
}
