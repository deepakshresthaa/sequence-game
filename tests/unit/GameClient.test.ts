/**
 * Unit Tests: GameClient
 *
 * Tests the GameClient class that provides high-level API for game networking
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GameClient } from '../../src/network/GameClient';

// Mock WebSocketClient
vi.mock('../../src/network/WebSocketClient', () => {
  return {
    WebSocketClient: class MockWebSocketClient {
      private messageHandler: ((message: any) => void) | null = null;

      async connect(): Promise<void> {
        return Promise.resolve();
      }

      send(message: any): void {
        // Mock implementation
      }

      onMessage(handler: (message: any) => void): void {
        this.messageHandler = handler;
      }

      close(): void {
        // Mock implementation
      }

      isConnected(): boolean {
        return true;
      }

      // Test helper to simulate receiving messages
      simulateMessage(message: any): void {
        if (this.messageHandler) {
          this.messageHandler(message);
        }
      }
    }
  };
});

describe('GameClient', () => {
  let gameClient: GameClient;

  beforeEach(() => {
    gameClient = new GameClient();
  });

  afterEach(() => {
    gameClient.disconnect();
  });

  describe('Connection', () => {
    it('should connect to server', async () => {
      await expect(gameClient.connect()).resolves.toBeUndefined();
    });

    it('should report connected status', async () => {
      await gameClient.connect();
      expect(gameClient.isConnected()).toBe(true);
    });
  });

  describe('Event Handlers', () => {
    it('should register event handler for game_created', async () => {
      await gameClient.connect();

      const handler = vi.fn();
      gameClient.on('game_created', handler);

      // Simulate server message
      const wsClient = (gameClient as any).wsClient;
      wsClient.simulateMessage({
        type: 'game_created',
        payload: { gameCode: 'ABC123', sessionToken: 'token123', playerIndex: 0 },
        timestamp: Date.now()
      });

      expect(handler).toHaveBeenCalledWith({
        gameCode: 'ABC123',
        sessionToken: 'token123',
        playerIndex: 0
      });
    });

    it('should support multiple handlers for same event', async () => {
      await gameClient.connect();

      const handler1 = vi.fn();
      const handler2 = vi.fn();
      gameClient.on('game_created', handler1);
      gameClient.on('game_created', handler2);

      const wsClient = (gameClient as any).wsClient;
      wsClient.simulateMessage({
        type: 'game_created',
        payload: { gameCode: 'ABC123' },
        timestamp: Date.now()
      });

      expect(handler1).toHaveBeenCalled();
      expect(handler2).toHaveBeenCalled();
    });

    it('should remove event handler with off()', async () => {
      await gameClient.connect();

      const handler = vi.fn();
      gameClient.on('game_created', handler);
      gameClient.off('game_created', handler);

      const wsClient = (gameClient as any).wsClient;
      wsClient.simulateMessage({
        type: 'game_created',
        payload: { gameCode: 'ABC123' },
        timestamp: Date.now()
      });

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('Game Operations', () => {
    beforeEach(async () => {
      await gameClient.connect();
    });

    it('should send create_game message', () => {
      const sendSpy = vi.spyOn((gameClient as any).wsClient, 'send');

      gameClient.createGame('TestPlayer');

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'create_game',
          payload: { playerName: 'TestPlayer' }
        })
      );
    });

    it('should send join_game message', () => {
      const sendSpy = vi.spyOn((gameClient as any).wsClient, 'send');

      gameClient.joinGame('ABC123', 'TestPlayer');

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'join_game',
          payload: { gameCode: 'ABC123', playerName: 'TestPlayer', sessionToken: undefined }
        })
      );
    });

    it('should send join_game with session token for reconnection', () => {
      const sendSpy = vi.spyOn((gameClient as any).wsClient, 'send');

      gameClient.joinGame('ABC123', 'TestPlayer', 'token123');

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'join_game',
          payload: { gameCode: 'ABC123', playerName: 'TestPlayer', sessionToken: 'token123' }
        })
      );
    });

    it('should send start_game message', () => {
      const sendSpy = vi.spyOn((gameClient as any).wsClient, 'send');

      gameClient.startGame();

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'start_game',
          payload: {}
        })
      );
    });

    it('should send game_move message for place_chip', () => {
      const sendSpy = vi.spyOn((gameClient as any).wsClient, 'send');

      gameClient.makeMove('place_chip', 'hearts-5', { row: 2, col: 3 });

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'game_move',
          payload: {
            moveType: 'place_chip',
            cardId: 'hearts-5',
            position: { row: 2, col: 3 }
          }
        })
      );
    });

    it('should send game_move message for remove_chip', () => {
      const sendSpy = vi.spyOn((gameClient as any).wsClient, 'send');

      gameClient.makeMove('remove_chip', 'spades-jack', { row: 5, col: 5 });

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'game_move',
          payload: {
            moveType: 'remove_chip',
            cardId: 'spades-jack',
            position: { row: 5, col: 5 }
          }
        })
      );
    });

    it('should send game_move message for discard_dead', () => {
      const sendSpy = vi.spyOn((gameClient as any).wsClient, 'send');

      gameClient.makeMove('discard_dead', 'hearts-ace');

      expect(sendSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'game_move',
          payload: {
            moveType: 'discard_dead',
            cardId: 'hearts-ace',
            position: undefined
          }
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should route error messages to error event handler', async () => {
      await gameClient.connect();

      const errorHandler = vi.fn();
      gameClient.on('error', errorHandler);

      const wsClient = (gameClient as any).wsClient;
      wsClient.simulateMessage({
        type: 'error',
        payload: { code: 'GAME_NOT_FOUND', message: 'Game not found' },
        timestamp: Date.now()
      });

      expect(errorHandler).toHaveBeenCalledWith({
        code: 'GAME_NOT_FOUND',
        message: 'Game not found'
      });
    });

    it('should handle invalid message format', async () => {
      await gameClient.connect();

      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const wsClient = (gameClient as any).wsClient;
      wsClient.simulateMessage({ invalid: 'message' });

      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Message Routing', () => {
    it('should route player_joined messages', async () => {
      await gameClient.connect();

      const handler = vi.fn();
      gameClient.on('player_joined', handler);

      const wsClient = (gameClient as any).wsClient;
      wsClient.simulateMessage({
        type: 'player_joined',
        payload: {
          gameCode: 'ABC123',
          playerName: 'Bob',
          opponentName: 'Alice'
        },
        timestamp: Date.now()
      });

      expect(handler).toHaveBeenCalledWith({
        gameCode: 'ABC123',
        playerName: 'Bob',
        opponentName: 'Alice'
      });
    });

    it('should route game_started messages', async () => {
      await gameClient.connect();

      const handler = vi.fn();
      gameClient.on('game_started', handler);

      const wsClient = (gameClient as any).wsClient;
      wsClient.simulateMessage({
        type: 'game_started',
        payload: {
          gameState: {},
          yourPlayerIndex: 0
        },
        timestamp: Date.now()
      });

      expect(handler).toHaveBeenCalledWith({
        gameState: {},
        yourPlayerIndex: 0
      });
    });

    it('should route move_made messages', async () => {
      await gameClient.connect();

      const handler = vi.fn();
      gameClient.on('move_made', handler);

      const wsClient = (gameClient as any).wsClient;
      wsClient.simulateMessage({
        type: 'move_made',
        payload: {
          move: {
            sequenceNumber: 1,
            playerIndex: 0,
            moveType: 'place_chip',
            cardId: 'hearts-5',
            position: { row: 2, col: 3 }
          },
          currentTurn: 1
        },
        timestamp: Date.now()
      });

      expect(handler).toHaveBeenCalledWith({
        move: {
          sequenceNumber: 1,
          playerIndex: 0,
          moveType: 'place_chip',
          cardId: 'hearts-5',
          position: { row: 2, col: 3 }
        },
        currentTurn: 1
      });
    });
  });
});
