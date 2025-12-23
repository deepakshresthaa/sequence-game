import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WebSocket } from 'ws';
import { GameWebSocketServer } from '../../src/network/WebSocketServer.js';
import { messageRouter } from '../../src/network/MessageRouter.js';
import { sessionManager } from '../../src/game/SessionManager.js';
import { gameCodeGenerator } from '../../src/game/GameCodeGenerator.js';

/**
 * Contract Test: create_game message
 *
 * Verifies that the create_game message contract is correctly implemented
 * according to contracts/websocket-api.md
 */

describe('Contract: create_game', () => {
  let server: GameWebSocketServer;
  let client: WebSocket;
  const TEST_PORT = 3001;

  beforeEach(async () => {
    // Clear state
    sessionManager.clear();
    gameCodeGenerator.clear();
    messageRouter.clear();

    // Start test server
    server = new GameWebSocketServer({ port: TEST_PORT });

    // Wait for server to be ready
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  afterEach(() => {
    if (client) {
      client.close();
    }
    server.close();
  });

  it('should return game_created with valid gameCode when player creates game', (done) => {
    client = new WebSocket(`ws://localhost:${TEST_PORT}`);

    client.on('open', () => {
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

      // Verify response structure
      expect(response.type).toBe('game_created');
      expect(response.payload).toBeDefined();
      expect(response.timestamp).toBeTypeOf('number');

      // Verify payload fields per contract
      expect(response.payload.gameCode).toMatch(/^[A-Z0-9]{6}$/);
      expect(response.payload.sessionToken).toBeDefined();
      expect(response.payload.sessionToken).toBeTypeOf('string');
      expect(response.payload.playerIndex).toBe(0);
      expect(response.payload.playerName).toBe('Alice');

      done();
    });

    client.on('error', (error) => {
      done(error);
    });
  });

  it('should validate playerName is 1-20 characters', (done) => {
    client = new WebSocket(`ws://localhost:${TEST_PORT}`);

    client.on('open', () => {
      const request = {
        type: 'create_game',
        payload: {
          playerName: '' // Empty name - invalid
        },
        timestamp: Date.now()
      };

      client.send(JSON.stringify(request));
    });

    client.on('message', (data: Buffer) => {
      const response = JSON.parse(data.toString());

      // Should receive error
      expect(response.type).toBe('error');
      expect(response.payload.code).toBeDefined();
      expect(response.payload.message).toBeDefined();

      done();
    });
  });

  it('should validate playerName is alphanumeric + spaces only', (done) => {
    client = new WebSocket(`ws://localhost:${TEST_PORT}`);

    client.on('open', () => {
      const request = {
        type: 'create_game',
        payload: {
          playerName: 'Alice@123' // Special characters - invalid
        },
        timestamp: Date.now()
      };

      client.send(JSON.stringify(request));
    });

    client.on('message', (data: Buffer) => {
      const response = JSON.parse(data.toString());

      // Should receive error
      expect(response.type).toBe('error');

      done();
    });
  });

  it('should generate unique game codes for multiple games', (done) => {
    const gameCodes = new Set<string>();
    let responsesReceived = 0;
    const GAMES_TO_CREATE = 5;

    client = new WebSocket(`ws://localhost:${TEST_PORT}`);

    client.on('open', () => {
      // Create 5 games
      for (let i = 0; i < GAMES_TO_CREATE; i++) {
        const request = {
          type: 'create_game',
          payload: {
            playerName: `Player${i}`
          },
          timestamp: Date.now()
        };

        client.send(JSON.stringify(request));
      }
    });

    client.on('message', (data: Buffer) => {
      const response = JSON.parse(data.toString());

      if (response.type === 'game_created') {
        gameCodes.add(response.payload.gameCode);
        responsesReceived++;

        if (responsesReceived === GAMES_TO_CREATE) {
          // All game codes should be unique
          expect(gameCodes.size).toBe(GAMES_TO_CREATE);
          done();
        }
      }
    });
  });
});
