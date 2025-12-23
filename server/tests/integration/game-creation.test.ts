import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WebSocket } from 'ws';
import { GameWebSocketServer } from '../../src/network/WebSocketServer.js';
import { messageRouter } from '../../src/network/MessageRouter.js';
import { sessionManager } from '../../src/game/SessionManager.js';
import { gameCodeGenerator } from '../../src/game/GameCodeGenerator.js';
import { connectionManager } from '../../src/network/ConnectionManager.js';

/**
 * Integration Test: Full Game Creation Flow
 *
 * Tests the complete flow from client sending create_game
 * to receiving game_created response with session stored.
 */

describe('Integration: Game Creation Flow', () => {
  let server: GameWebSocketServer;
  let client: WebSocket;
  const TEST_PORT = 3002;

  beforeEach(async () => {
    // Clear all state
    sessionManager.clear();
    gameCodeGenerator.clear();
    messageRouter.clear();
    connectionManager.clear();

    // Start test server
    server = new GameWebSocketServer({ port: TEST_PORT });

    // Register handlers (will be implemented in T023-T024)
    // For now, this test will fail as handlers aren't registered yet

    // Wait for server to be ready
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  afterEach(() => {
    if (client) {
      client.close();
    }
    server.close();
  });

  it('should complete full game creation flow', (done) => {
    client = new WebSocket(`ws://localhost:${TEST_PORT}`);

    client.on('open', () => {
      // Send create_game message
      const request = {
        type: 'create_game',
        payload: {
          playerName: 'Alice'
        },
        timestamp: Date.now()
      };

      client.send(JSON.stringify(request));
    });

    client.on('message', (data: Buffer) => {
      const response = JSON.parse(data.toString());

      if (response.type === 'game_created') {
        // Verify response
        expect(response.payload.gameCode).toBeDefined();
        expect(response.payload.sessionToken).toBeDefined();
        expect(response.payload.playerIndex).toBe(0);
        expect(response.payload.playerName).toBe('Alice');

        // Verify session was stored
        const session = sessionManager.findByCode(response.payload.gameCode);
        expect(session).toBeDefined();
        expect(session?.status).toBe('waiting');
        expect(session?.host.playerName).toBe('Alice');
        expect(session?.guest).toBeNull();

        // Verify session can be found by token
        const sessionByToken = sessionManager.findByToken(response.payload.sessionToken);
        expect(sessionByToken).toBeDefined();
        expect(sessionByToken?.gameCode).toBe(response.payload.gameCode);

        done();
      }
    });

    client.on('error', (error) => {
      done(error);
    });
  }, 5000); // 5 second timeout

  it('should handle multiple concurrent game creations', (done) => {
    const players = ['Alice', 'Bob', 'Charlie'];
    const responses: any[] = [];
    let connectionsOpened = 0;

    const clients = players.map((name, index) => {
      const ws = new WebSocket(`ws://localhost:${TEST_PORT}`);

      ws.on('open', () => {
        connectionsOpened++;

        if (connectionsOpened === players.length) {
          // All connected, send create_game messages
          clients.forEach((client, i) => {
            const request = {
              type: 'create_game',
              payload: {
                playerName: players[i]
              },
              timestamp: Date.now()
            };

            client.send(JSON.stringify(request));
          });
        }
      });

      ws.on('message', (data: Buffer) => {
        const response = JSON.parse(data.toString());

        if (response.type === 'game_created') {
          responses.push(response);

          if (responses.length === players.length) {
            // All responses received
            // Verify all game codes are unique
            const gameCodes = responses.map(r => r.payload.gameCode);
            const uniqueCodes = new Set(gameCodes);
            expect(uniqueCodes.size).toBe(players.length);

            // Verify all sessions are stored
            expect(sessionManager.count()).toBe(players.length);

            // Clean up
            clients.forEach(c => c.close());
            done();
          }
        }
      });

      return ws;
    });
  }, 10000); // 10 second timeout

  it('should reject invalid player names', (done) => {
    client = new WebSocket(`ws://localhost:${TEST_PORT}`);

    const testCases = [
      { name: '', expectedError: true }, // Empty
      { name: 'a'.repeat(21), expectedError: true }, // Too long
      { name: 'Alice@123', expectedError: true }, // Special chars
      { name: 'Valid Name', expectedError: false }, // Valid
    ];

    let testIndex = 0;
    const results: boolean[] = [];

    client.on('open', () => {
      sendNextTest();
    });

    function sendNextTest() {
      if (testIndex >= testCases.length) {
        // All tests complete
        // Verify we got expected number of errors
        const errorCount = results.filter(r => r).length;
        const validCount = results.filter(r => !r).length;
        expect(errorCount).toBe(3); // 3 invalid names
        expect(validCount).toBe(1); // 1 valid name
        done();
        return;
      }

      const testCase = testCases[testIndex];
      const request = {
        type: 'create_game',
        payload: {
          playerName: testCase.name
        },
        timestamp: Date.now()
      };

      client.send(JSON.stringify(request));
    }

    client.on('message', (data: Buffer) => {
      const response = JSON.parse(data.toString());
      const testCase = testCases[testIndex];

      if (testCase.expectedError) {
        expect(response.type).toBe('error');
        results.push(true);
      } else {
        expect(response.type).toBe('game_created');
        results.push(false);
      }

      testIndex++;
      sendNextTest();
    });
  }, 10000);
});
