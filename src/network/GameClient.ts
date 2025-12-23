import { WebSocketClient } from './WebSocketClient';

/**
 * GameClient
 *
 * High-level API for game networking operations.
 * Provides type-safe methods for:
 * - Creating games
 * - Joining games
 * - Making moves
 * - Handling game events
 *
 * Based on contracts/websocket-api.md
 */

export type GameEventHandler = (event: any) => void;

export class GameClient {
  private wsClient: WebSocketClient;
  private eventHandlers: Map<string, Set<GameEventHandler>> = new Map();

  constructor(wsUrl?: string) {
    this.wsClient = new WebSocketClient(wsUrl);

    // Setup message routing
    this.wsClient.onMessage((message) => {
      this.routeMessage(message);
    });
  }

  /**
   * Connect to game server
   */
  async connect(): Promise<void> {
    await this.wsClient.connect();
  }

  /**
   * Route incoming messages to event handlers
   * @private
   */
  private routeMessage(message: any): void {
    if (!message || !message.type) {
      console.error('Invalid message format:', message);
      return;
    }

    const handlers = this.eventHandlers.get(message.type);
    if (handlers) {
      handlers.forEach(handler => handler(message.payload));
    }
  }

  /**
   * Register event handler for a specific message type
   * @param eventType Message type (e.g., 'game_created', 'move_made')
   * @param handler Handler function
   */
  on(eventType: string, handler: GameEventHandler): void {
    if (!this.eventHandlers.has(eventType)) {
      this.eventHandlers.set(eventType, new Set());
    }
    this.eventHandlers.get(eventType)!.add(handler);
  }

  /**
   * Remove event handler
   * @param eventType Message type
   * @param handler Handler function to remove
   */
  off(eventType: string, handler: GameEventHandler): void {
    const handlers = this.eventHandlers.get(eventType);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  /**
   * Send message to server
   * @private
   */
  private send(type: string, payload: any): void {
    this.wsClient.send({
      type,
      payload,
      timestamp: Date.now()
    });
  }

  /**
   * Create a new game
   * @param playerName Player's display name
   *
   * Implementation will be added in Phase 3 (US1)
   */
  createGame(playerName: string): void {
    this.send('create_game', { playerName });
  }

  /**
   * Join an existing game
   * @param gameCode 6-character game code
   * @param playerName Player's display name
   * @param sessionToken Optional session token for reconnection
   *
   * Implementation will be added in Phase 4 (US2)
   */
  joinGame(gameCode: string, playerName: string, sessionToken?: string): void {
    this.send('join_game', { gameCode, playerName, sessionToken });
  }

  /**
   * Start the game (host only)
   *
   * Implementation will be added in Phase 5 (US3)
   */
  startGame(): void {
    this.send('start_game', {});
  }

  /**
   * Make a game move
   * @param moveType Type of move
   * @param cardId Card being played
   * @param position Optional board position
   *
   * Implementation will be added in Phase 5 (US3)
   */
  makeMove(moveType: 'place_chip' | 'remove_chip' | 'discard_dead', cardId: string, position?: { row: number; col: number }): void {
    this.send('game_move', { moveType, cardId, position });
  }

  /**
   * Report game end when winner is detected
   * @param winner Color of the winning player
   * @param winnerPlayerIndex Index of the winning player (0 or 1)
   *
   * Phase 5 (US3) - Game ending
   */
  reportGameEnd(winner: 'blue' | 'green', winnerPlayerIndex: 0 | 1): void {
    this.send('game_end', { winner, winnerPlayerIndex });
  }

  /**
   * Send heartbeat to keep connection alive
   *
   * Implementation will be added in Phase 8 (Polish)
   */
  sendHeartbeat(): void {
    this.send('heartbeat', {});
  }

  /**
   * Close connection
   */
  disconnect(): void {
    this.wsClient.close();
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.wsClient.isConnected();
  }
}
