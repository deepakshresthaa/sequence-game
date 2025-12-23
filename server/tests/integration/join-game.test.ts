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
 * Integration Test: Join Game Flow
 *
 * Tests the complete join game flow from WebSocket connection
 * through message handling to session update and notification.
 *
 * This verifies that all components work together correctly:
 * - WebSocketServer receives join_game message
 * - MessageRouter dispatches to JoinGameHandler
 * - JoinGameHandler validates game code and adds guest
 * - SessionManager updates session with guest
 * - ConnectionManager registers guest connection
 * - Both host and guest receive player_joined notifications
 */

describe('Integration: Join Game Flow', () => {
  let server: GameWebSocketServer;
  let hostClient: WebSocket;
  let guestClient: WebSocket;
  const TEST_PORT = 3004;
  let gameCode: string;

  beforeEach(async () => {
    // Clear all state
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

  it('should complete full join game flow with notifications', async () => {
    await new Promise<void>((resolve) => {
      let hostNotified = false;
      let guestJoined = false;

      // Step 1: Host creates game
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
          gameCode = response.payload.gameCode;

          // Step 2: Guest joins the game
          guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

          guestClient.on('open', () => {
            const joinRequest = {
              type: 'join_game',
              payload: { gameCode, playerName: 'Bob' },
              timestamp: Date.now()
            };
            guestClient.send(JSON.stringify(joinRequest));
          });

          guestClient.on('message', (guestData: Buffer) => {
            const guestResponse = JSON.parse(guestData.toString());

            if (guestResponse.type === 'player_joined') {
              // Step 3: Verify guest receives correct response
              expect(guestResponse.payload.playerName).toBe('Bob');
              expect(guestResponse.payload.opponentName).toBe('Alice');
              expect(guestResponse.payload.playerIndex).toBe(1);
              expect(guestResponse.payload.sessionToken).toBeDefined();
              guestJoined = true;

              // Check if both notifications received
              if (hostNotified && guestJoined) {
                resolve();
              }
            }
          });
        } else if (response.type === 'player_joined') {
          // Step 4: Verify host receives notification
          expect(response.payload.playerName).toBe('Bob');
          expect(response.payload.opponentName).toBe('Alice');
          expect(response.payload.playerIndex).toBe(0); // Host perspective
          hostNotified = true;

          // Check if both notifications received
          if (hostNotified && guestJoined) {
            resolve();
          }
        }
      });
    });
  });

  it('should update session state correctly after join', async () => {
    await new Promise<void>((resolve) => {
      // Create game first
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

          // Verify initial session state
          const sessionBefore = sessionManager.findByCode(gameCode);
          expect(sessionBefore?.status).toBe('waiting');
          expect(sessionBefore?.guest).toBeNull();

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
              // Verify session updated correctly
              const sessionAfter = sessionManager.findByCode(gameCode);

              expect(sessionAfter?.guest).toBeDefined();
              expect(sessionAfter?.guest?.playerName).toBe('Bob');
              expect(sessionAfter?.guest?.playerIndex).toBe(1);
              expect(sessionAfter?.guest?.sessionToken).toBe(guestResponse.payload.sessionToken);
              expect(sessionAfter?.status).toBe('waiting'); // Still waiting until start_game

              // Verify guest token mapping
              const sessionByToken = sessionManager.findByToken(guestResponse.payload.sessionToken);
              expect(sessionByToken?.gameCode).toBe(gameCode);

              // Verify connection registered
              expect(connectionManager.count()).toBe(2); // Host + Guest

              resolve();
            }
          });
        }
      });
    });
  });

  it('should reject join when game does not exist', async () => {
    await new Promise<void>((resolve) => {
      guestClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      guestClient.on('open', () => {
        const request = {
          type: 'join_game',
          payload: { gameCode: 'XXXXXX', playerName: 'Bob' }, // Valid format but doesn't exist
          timestamp: Date.now()
        };
        guestClient.send(JSON.stringify(request));
      });

      guestClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        expect(response.type).toBe('error');
        expect(response.payload.code).toBe('GAME_NOT_FOUND');
        expect(response.payload.message).toBeDefined();

        // Verify session was NOT created
        const session = sessionManager.findByCode('XXXXXX');
        expect(session).toBeUndefined();

        resolve();
      });
    });
  });

  // Helper function to create test game
  async function createTestGame(playerName: string = 'Alice'): Promise<string> {
    return new Promise((resolve) => {
      hostClient = new WebSocket(`ws://localhost:${TEST_PORT}`);

      hostClient.on('open', () => {
        hostClient.send(JSON.stringify({
          type: 'create_game',
          payload: { playerName },
          timestamp: Date.now()
        }));
      });

      hostClient.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());
        if (response.type === 'game_created') {
          resolve(response.payload.gameCode);
        }
      });
    });
  }
});
