import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WebSocket } from 'ws';
import { GameWebSocketServer } from '../../src/network/WebSocketServer.js';
import { messageRouter } from '../../src/network/MessageRouter.js';
import { sessionManager } from '../../src/game/SessionManager.js';
import { gameCodeGenerator } from '../../src/game/GameCodeGenerator.js';
import { connectionManager } from '../../src/network/ConnectionManager.js';
import { handleCreateGame } from '../../src/handlers/CreateGameHandler.js';
import { handleJoinGame } from '../../src/handlers/JoinGameHandler.js';
import { handleStartGame } from '../../src/handlers/StartGameHandler.js';

/**
 * Contract Test: start_game message
 *
 * Verifies that the start_game message contract is correctly implemented
 * according to contracts/websocket-api.md
 */

describe('Contract: start_game', () => {
  let server: GameWebSocketServer;
  let hostClient: WebSocket;
  let guestClient: WebSocket;
  const TEST_PORT = 3005;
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
    messageRouter.register('start_game', handleStartGame);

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

  it('should send game_started to both players when host starts game', async () => {
    await new Promise<void>((resolve) => {
      let hostReceivedGameStarted = false;
      let guestReceivedGameStarted = false;

      // Step 1: Host creates game
      hostClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      hostClient.on('open', () => {
        hostClient.send(JSON.stringify({
          type: 'create_game',
          payload: { playerName: 'Alice' },
          timestamp: Date.now()
        }));
      });

      hostClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        if (response.type === 'game_created') {
          gameCode = response.payload.gameCode;

          // Step 2: Guest joins
          guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

          guestClient.on('open', () => {
            guestClient.send(JSON.stringify({
              type: 'join_game',
              payload: { gameCode, playerName: 'Bob' },
              timestamp: Date.now()
            }));
          });

          guestClient.on('message', (guestData: Buffer) => {
            const guestResponse = JSON.parse(guestData.toString());

            if (guestResponse.type === 'game_started') {
              // Verify guest receives game_started
              expect(guestResponse.payload).toBeDefined();
              expect(guestResponse.payload.gameState).toBeDefined();
              expect(guestResponse.payload.gameState.board).toBeDefined();
              expect(guestResponse.payload.gameState.players).toHaveLength(2);
              expect(guestResponse.payload.gameState.currentTurn).toBeTypeOf('number');
              expect(guestResponse.payload.yourPlayerIndex).toBe(1); // Guest is player 1
              expect(guestResponse.timestamp).toBeTypeOf('number');

              guestReceivedGameStarted = true;

              // Check if both received
              if (hostReceivedGameStarted && guestReceivedGameStarted) {
                resolve();
              }
            }
          });
        } else if (response.type === 'player_joined') {
          // Step 3: Host starts game
          hostClient.send(JSON.stringify({
            type: 'start_game',
            payload: {},
            timestamp: Date.now()
          }));
        } else if (response.type === 'game_started') {
          // Verify host receives game_started
          expect(response.payload).toBeDefined();
          expect(response.payload.gameState).toBeDefined();
          expect(response.payload.gameState.board).toBeDefined();
          expect(response.payload.gameState.players).toHaveLength(2);
          expect(response.payload.gameState.players[0].name).toBe('Alice');
          expect(response.payload.gameState.players[1].name).toBe('Bob');
          expect(response.payload.gameState.players[0].hand).toBeDefined();
          expect(response.payload.gameState.players[1].hand).toBeDefined();
          expect(response.payload.gameState.currentTurn).toBeTypeOf('number');
          expect(response.payload.yourPlayerIndex).toBe(0); // Host is player 0
          expect(response.timestamp).toBeTypeOf('number');

          hostReceivedGameStarted = true;

          // Check if both received
          if (hostReceivedGameStarted && guestReceivedGameStarted) {
            resolve();
          }
        }
      });
    });
  });

  it('should return error when guest tries to start game (NOT_HOST)', async () => {
    await new Promise<void>((resolve) => {
      // Create game and join as guest
      hostClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      hostClient.on('open', () => {
        hostClient.send(JSON.stringify({
          type: 'create_game',
          payload: { playerName: 'Alice' },
          timestamp: Date.now()
        }));
      });

      hostClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        if (response.type === 'game_created') {
          gameCode = response.payload.gameCode;

          // Guest joins
          guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

          guestClient.on('open', () => {
            guestClient.send(JSON.stringify({
              type: 'join_game',
              payload: { gameCode, playerName: 'Bob' },
              timestamp: Date.now()
            }));
          });

          guestClient.on('message', (guestData: Buffer) => {
            const guestResponse = JSON.parse(guestData.toString());

            if (guestResponse.type === 'player_joined') {
              // Guest tries to start game (should fail)
              guestClient.send(JSON.stringify({
                type: 'start_game',
                payload: {},
                timestamp: Date.now()
              }));
            } else if (guestResponse.type === 'error') {
              // Verify error response
              expect(guestResponse.payload.code).toBe('NOT_HOST');
              expect(guestResponse.payload.message).toBeDefined();
              expect(guestResponse.timestamp).toBeTypeOf('number');

              resolve();
            }
          });
        }
      });
    });
  });

  it('should return error when trying to start with only one player (WAITING_FOR_PLAYERS)', async () => {
    await new Promise<void>((resolve) => {
      hostClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      hostClient.on('open', () => {
        hostClient.send(JSON.stringify({
          type: 'create_game',
          payload: { playerName: 'Alice' },
          timestamp: Date.now()
        }));
      });

      hostClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        if (response.type === 'game_created') {
          // Host tries to start game immediately (no guest yet)
          hostClient.send(JSON.stringify({
            type: 'start_game',
            payload: {},
            timestamp: Date.now()
          }));
        } else if (response.type === 'error') {
          // Verify error response
          expect(response.payload.code).toBe('WAITING_FOR_PLAYERS');
          expect(response.payload.message).toBeDefined();
          expect(response.timestamp).toBeTypeOf('number');

          resolve();
        }
      });
    });
  });

  it('should return error when trying to start already started game (GAME_ALREADY_STARTED)', async () => {
    await new Promise<void>((resolve) => {
      let gameStarted = false;

      hostClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      hostClient.on('open', () => {
        hostClient.send(JSON.stringify({
          type: 'create_game',
          payload: { playerName: 'Alice' },
          timestamp: Date.now()
        }));
      });

      hostClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        if (response.type === 'game_created') {
          gameCode = response.payload.gameCode;

          // Guest joins
          guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

          guestClient.on('open', () => {
            guestClient.send(JSON.stringify({
              type: 'join_game',
              payload: { gameCode, playerName: 'Bob' },
              timestamp: Date.now()
            }));
          });
        } else if (response.type === 'player_joined') {
          // Host starts game
          hostClient.send(JSON.stringify({
            type: 'start_game',
            payload: {},
            timestamp: Date.now()
          }));
        } else if (response.type === 'game_started' && !gameStarted) {
          gameStarted = true;

          // Host tries to start again (should fail)
          hostClient.send(JSON.stringify({
            type: 'start_game',
            payload: {},
            timestamp: Date.now()
          }));
        } else if (response.type === 'error' && gameStarted) {
          // Verify error response
          expect(response.payload.code).toBe('GAME_ALREADY_STARTED');
          expect(response.payload.message).toBeDefined();
          expect(response.timestamp).toBeTypeOf('number');

          resolve();
        }
      });
    });
  });
});
