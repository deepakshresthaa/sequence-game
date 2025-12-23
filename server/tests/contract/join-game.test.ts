import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WebSocket } from 'ws';
import { GameWebSocketServer } from '../../src/network/WebSocketServer.js';
import { messageRouter } from '../../src/network/MessageRouter.js';
import { sessionManager } from '../../src/game/SessionManager.js';
import { gameCodeGenerator } from '../../src/game/GameCodeGenerator.js';
import { connectionManager } from '../../src/network/ConnectionManager.js';
import { handleCreateGame } from '../../src/handlers/CreateGameHandler.js';
import { handleJoinGame } from '../../src/handlers/JoinGameHandler.js';

/**
 * Contract Test: join_game message
 *
 * Verifies that the join_game message contract is correctly implemented
 * according to contracts/websocket-api.md
 */

describe('Contract: join_game', () => {
  let server: GameWebSocketServer;
  let hostClient: WebSocket;
  let guestClient: WebSocket;
  const TEST_PORT = 3003;
  let gameCode: string;

  beforeEach(async () => {
    // Clear state
    sessionManager.clear();
    gameCodeGenerator.clear();
    messageRouter.clear();
    connectionManager.clear();

    // Register handlers
    messageRouter.register('create_game', handleCreateGame);
    messageRouter.register('join_game', handleJoinGame);

    // Start test server
    server = new GameWebSocketServer({ port: TEST_PORT });

    // Setup connection handlers
    server.onConnection((ws, _request) => {
      connectionManager.setupHandlers(ws, {
        onMessage: (ws, data) => messageRouter.route(ws, data),
        onClose: (_ws) => connectionManager.unregister(ws),
        onError: (_ws, error) => console.error('WebSocket error:', error)
      });
    });

    // Wait for server to be ready
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  afterEach(() => {
    if (hostClient) hostClient.close();
    if (guestClient) guestClient.close();
    server.close();
  });

  it('should return player_joined when guest joins valid game', async () => {
    // First create a game
    gameCode = await createTestGame();

    // Now join as guest
    await new Promise<void>((resolve) => {
      guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      guestClient.on('open', () => {
        const request = {
          type: 'join_game',
          payload: {
            gameCode,
            playerName: 'Bob'
          },
          timestamp: Date.now()
        };

        guestClient.send(JSON.stringify(request));
      });

      guestClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        if (response.type === 'player_joined') {
          // Verify response structure
          expect(response.payload).toBeDefined();
          expect(response.payload.playerName).toBe('Bob');
          expect(response.payload.opponentName).toBe('Alice');
          expect(response.payload.playerIndex).toBe(1); // Guest is always index 1
          expect(response.payload.sessionToken).toBeDefined();
          expect(response.timestamp).toBeTypeOf('number');

          resolve();
        }
      });
    });
  });

  it('should return error for invalid game code', async () => {
    await new Promise<void>((resolve) => {
      guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      guestClient.on('open', () => {
        const request = {
          type: 'join_game',
          payload: {
            gameCode: 'XXXXXX', // Valid format but doesn't exist
            playerName: 'Bob'
          },
          timestamp: Date.now()
        };

        guestClient.send(JSON.stringify(request));
      });

      guestClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        expect(response.type).toBe('error');
        expect(response.payload.code).toBe('GAME_NOT_FOUND');
        expect(response.payload.message).toBeDefined();

        resolve();
      });
    });
  });

  it('should return error when game is already full', async () => {
    // Create game and join as first guest
    gameCode = await createTestGame();
    await joinTestGame(gameCode, 'Bob');

    // Try to join as second guest (should fail)
    await new Promise<void>((resolve) => {
      const secondGuest = new WebSocket(`ws://localhost:${TEST_PORT}`);

      secondGuest.on('open', () => {
        const request = {
          type: 'join_game',
          payload: {
            gameCode,
            playerName: 'Charlie'
          },
          timestamp: Date.now()
        };

        secondGuest.send(JSON.stringify(request));
      });

      secondGuest.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        expect(response.type).toBe('error');
        expect(response.payload.code).toBe('GAME_FULL');

        secondGuest.close();
        resolve();
      });
    });
  });

  it('should notify host when guest joins', async () => {
    await new Promise<void>((resolve) => {
      let hostNotified = false;

      hostClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      hostClient.on('open', () => {
        // Create game
        const request = {
          type: 'create_game',
          payload: { playerName: 'Alice' },
          timestamp: Date.now()
        };
        hostClient.send(JSON.stringify(request));
      });

      hostClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        if (response.type === 'game_created') {
          gameCode = response.payload.gameCode;

          // Now join as guest
          guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);
          guestClient.on('open', () => {
            const joinRequest = {
              type: 'join_game',
              payload: { gameCode, playerName: 'Bob' },
              timestamp: Date.now()
            };
            guestClient.send(JSON.stringify(joinRequest));
          });
        } else if (response.type === 'player_joined') {
          // Host receives notification
          expect(response.payload.playerName).toBe('Bob');
          expect(response.payload.opponentName).toBe('Alice');
          expect(response.payload.playerIndex).toBe(0); // Host index
          hostNotified = true;
          resolve();
        }
      });
    });
  });

  // Helper function to create a test game
  async function createTestGame(): Promise<string> {
    return new Promise((resolve) => {
      hostClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      hostClient.on('open', () => {
        const request = {
          type: 'create_game',
          payload: { playerName: 'Alice' },
          timestamp: Date.now()
        };
        hostClient.send(JSON.stringify(request));
      });

      hostClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());
        if (response.type === 'game_created') {
          resolve(response.payload.gameCode);
        }
      });
    });
  }

  // Helper function to join a test game
  async function joinTestGame(code: string, playerName: string): Promise<void> {
    return new Promise((resolve) => {
      guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      guestClient.on('open', () => {
        const request = {
          type: 'join_game',
          payload: { gameCode: code, playerName },
          timestamp: Date.now()
        };
        guestClient.send(JSON.stringify(request));
      });

      guestClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());
        if (response.type === 'player_joined') {
          resolve();
        }
      });
    });
  }
});
