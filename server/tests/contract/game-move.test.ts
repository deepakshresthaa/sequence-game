/**
 * Contract Tests: game_move message
 *
 * Verifies that game_move message handling complies with websocket-api.md
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import WebSocket from 'ws';
import { startServer, stopServer } from '../test-helpers.js';

describe('Contract: game_move', () => {
  let server: any;
  let hostWs: WebSocket;
  let guestWs: WebSocket;
  let gameCode: string;

  beforeEach(async () => {
    server = await startServer();

    // Setup: Create game with host
    hostWs = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => hostWs.once('open', resolve));

    // Create game
    const createMsg = {
      type: 'create_game',
      payload: { playerName: 'Host' },
      timestamp: Date.now()
    };
    hostWs.send(JSON.stringify(createMsg));

    const createResponse: any = await new Promise(resolve => {
      hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });
    gameCode = createResponse.payload.gameCode;

    // Join with guest
    guestWs = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => guestWs.once('open', resolve));

    const joinMsg = {
      type: 'join_game',
      payload: { gameCode, playerName: 'Guest' },
      timestamp: Date.now()
    };
    guestWs.send(JSON.stringify(joinMsg));

    // Wait for both players to receive join confirmation
    await Promise.all([
      new Promise(resolve => guestWs.once('message', resolve)),
      new Promise(resolve => hostWs.once('message', resolve))
    ]);

    // Start game
    const startMsg = {
      type: 'start_game',
      payload: {},
      timestamp: Date.now()
    };
    hostWs.send(JSON.stringify(startMsg));

    // Wait for both players to receive game_started
    await Promise.all([
      new Promise(resolve => hostWs.once('message', resolve)),
      new Promise(resolve => guestWs.once('message', resolve))
    ]);
  });

  afterEach(async () => {
    hostWs?.close();
    guestWs?.close();
    await stopServer(server);
  });

  it('should broadcast move_made to both players when host makes valid move', async () => {
    const moveMsg = {
      type: 'game_move',
      payload: {
        moveType: 'place_chip',
        cardId: 'hearts-5',
        position: { row: 2, col: 3 }
      },
      timestamp: Date.now()
    };

    hostWs.send(JSON.stringify(moveMsg));

    // Both players should receive move_made
    const [hostResponse, guestResponse]: any = await Promise.all([
      new Promise(resolve => hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      })),
      new Promise(resolve => guestWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      }))
    ]);

    // Verify host response
    expect(hostResponse.type).toBe('move_made');
    expect(hostResponse.payload.move).toBeDefined();
    expect(hostResponse.payload.move.playerIndex).toBe(0);
    expect(hostResponse.payload.move.moveType).toBe('place_chip');
    expect(hostResponse.payload.move.cardId).toBe('hearts-5');
    expect(hostResponse.payload.move.position).toEqual({ row: 2, col: 3 });
    expect(hostResponse.payload.currentTurn).toBe(1); // Turn switches to guest

    // Verify guest response (should be identical)
    expect(guestResponse.type).toBe('move_made');
    expect(guestResponse.payload.move.playerIndex).toBe(0);
    expect(guestResponse.payload.currentTurn).toBe(1);
  });

  it('should return error when player tries to move out of turn', async () => {
    // Guest tries to move on host's turn
    const moveMsg = {
      type: 'game_move',
      payload: {
        moveType: 'place_chip',
        cardId: 'spades-7',
        position: { row: 3, col: 4 }
      },
      timestamp: Date.now()
    };

    guestWs.send(JSON.stringify(moveMsg));

    const response: any = await new Promise(resolve => {
      guestWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    expect(response.type).toBe('error');
    expect(response.payload.code).toBe('NOT_YOUR_TURN');
  });

  it('should handle remove_chip move type (One-Eyed Jack)', async () => {
    const moveMsg = {
      type: 'game_move',
      payload: {
        moveType: 'remove_chip',
        cardId: 'spades-jack',
        position: { row: 5, col: 5 }
      },
      timestamp: Date.now()
    };

    hostWs.send(JSON.stringify(moveMsg));

    const response: any = await new Promise(resolve => {
      hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    expect(response.type).toBe('move_made');
    expect(response.payload.move.moveType).toBe('remove_chip');
  });

  it('should handle discard_dead move type', async () => {
    const moveMsg = {
      type: 'game_move',
      payload: {
        moveType: 'discard_dead',
        cardId: 'hearts-ace',
        position: null
      },
      timestamp: Date.now()
    };

    hostWs.send(JSON.stringify(moveMsg));

    const response: any = await new Promise(resolve => {
      hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    expect(response.type).toBe('move_made');
    expect(response.payload.move.moveType).toBe('discard_dead');
    expect(response.payload.move.position).toBeNull();
  });

  it('should increment sequence number for each move', async () => {
    // Host makes first move
    const move1 = {
      type: 'game_move',
      payload: {
        moveType: 'place_chip',
        cardId: 'hearts-5',
        position: { row: 2, col: 3 }
      },
      timestamp: Date.now()
    };
    hostWs.send(JSON.stringify(move1));

    const response1: any = await new Promise(resolve => {
      hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    // Clear guest's message queue
    await new Promise(resolve => guestWs.once('message', resolve));

    // Guest makes second move
    const move2 = {
      type: 'game_move',
      payload: {
        moveType: 'place_chip',
        cardId: 'diamonds-3',
        position: { row: 4, col: 5 }
      },
      timestamp: Date.now()
    };
    guestWs.send(JSON.stringify(move2));

    const response2: any = await new Promise(resolve => {
      guestWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    expect(response1.payload.move.sequenceNumber).toBe(1);
    expect(response2.payload.move.sequenceNumber).toBe(2);
  });
});
