/**
 * Integration Test: Full Multiplayer Flow
 *
 * Tests the complete multiplayer game flow from creation to gameplay
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import WebSocket from 'ws';
import { startServer, stopServer } from '../test-helpers.js';

describe('Integration: Full Multiplayer Flow', () => {
  let server: any;
  let hostWs: WebSocket;
  let guestWs: WebSocket;

  beforeEach(async () => {
    server = await startServer();
  });

  afterEach(async () => {
    hostWs?.close();
    guestWs?.close();
    await stopServer(server);
  });

  it('should complete full game flow: create → join → start → move → move', async () => {
    // Step 1: Host creates game
    hostWs = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => hostWs.once('open', resolve));

    const createMsg = {
      type: 'create_game',
      payload: { playerName: 'Alice' },
      timestamp: Date.now()
    };
    hostWs.send(JSON.stringify(createMsg));

    const gameCreated: any = await new Promise(resolve => {
      hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    expect(gameCreated.type).toBe('game_created');
    expect(gameCreated.payload.gameCode).toBeDefined();
    expect(gameCreated.payload.sessionToken).toBeDefined();
    expect(gameCreated.payload.playerIndex).toBe(0);
    const gameCode = gameCreated.payload.gameCode;

    // Step 2: Guest joins game
    guestWs = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => guestWs.once('open', resolve));

    const joinMsg = {
      type: 'join_game',
      payload: { gameCode, playerName: 'Bob' },
      timestamp: Date.now()
    };
    guestWs.send(JSON.stringify(joinMsg));

    // Both players receive player_joined
    const [guestJoined, hostNotified]: any = await Promise.all([
      new Promise(resolve => guestWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      })),
      new Promise(resolve => hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      }))
    ]);

    expect(guestJoined.type).toBe('player_joined');
    expect(guestJoined.payload.playerIndex).toBe(1);
    expect(hostNotified.type).toBe('player_joined');

    // Step 3: Host starts game
    const startMsg = {
      type: 'start_game',
      payload: {},
      timestamp: Date.now()
    };
    hostWs.send(JSON.stringify(startMsg));

    // Both players receive game_started
    const [hostStarted, guestStarted]: any = await Promise.all([
      new Promise(resolve => hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      })),
      new Promise(resolve => guestWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      }))
    ]);

    expect(hostStarted.type).toBe('game_started');
    expect(hostStarted.payload.yourPlayerIndex).toBe(0);
    expect(guestStarted.type).toBe('game_started');
    expect(guestStarted.payload.yourPlayerIndex).toBe(1);

    // Step 4: Host makes first move
    const hostMove = {
      type: 'game_move',
      payload: {
        moveType: 'place_chip',
        cardId: 'hearts-5',
        position: { row: 2, col: 3 }
      },
      timestamp: Date.now()
    };
    hostWs.send(JSON.stringify(hostMove));

    // Both players receive move_made
    const [hostMoveResponse, guestMoveResponse]: any = await Promise.all([
      new Promise(resolve => hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      })),
      new Promise(resolve => guestWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      }))
    ]);

    expect(hostMoveResponse.type).toBe('move_made');
    expect(hostMoveResponse.payload.move.playerIndex).toBe(0);
    expect(hostMoveResponse.payload.currentTurn).toBe(1); // Turn switches to guest
    expect(guestMoveResponse.type).toBe('move_made');
    expect(guestMoveResponse.payload.currentTurn).toBe(1);

    // Step 5: Guest makes second move
    const guestMove = {
      type: 'game_move',
      payload: {
        moveType: 'place_chip',
        cardId: 'diamonds-7',
        position: { row: 4, col: 5 }
      },
      timestamp: Date.now()
    };
    guestWs.send(JSON.stringify(guestMove));

    // Both players receive move_made
    const [hostMoveResponse2, guestMoveResponse2]: any = await Promise.all([
      new Promise(resolve => hostWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      })),
      new Promise(resolve => guestWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      }))
    ]);

    expect(guestMoveResponse2.type).toBe('move_made');
    expect(guestMoveResponse2.payload.move.playerIndex).toBe(1);
    expect(guestMoveResponse2.payload.currentTurn).toBe(0); // Turn switches back to host
    expect(hostMoveResponse2.type).toBe('move_made');
  });

  it('should enforce turn order correctly', async () => {
    // Setup: Create, join, start game
    hostWs = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => hostWs.once('open', resolve));

    hostWs.send(JSON.stringify({
      type: 'create_game',
      payload: { playerName: 'Alice' },
      timestamp: Date.now()
    }));

    const created: any = await new Promise(resolve => {
      hostWs.once('message', (data) => resolve(JSON.parse(data.toString())));
    });
    const gameCode = created.payload.gameCode;

    guestWs = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => guestWs.once('open', resolve));

    guestWs.send(JSON.stringify({
      type: 'join_game',
      payload: { gameCode, playerName: 'Bob' },
      timestamp: Date.now()
    }));

    await Promise.all([
      new Promise(resolve => guestWs.once('message', resolve)),
      new Promise(resolve => hostWs.once('message', resolve))
    ]);

    hostWs.send(JSON.stringify({
      type: 'start_game',
      payload: {},
      timestamp: Date.now()
    }));

    await Promise.all([
      new Promise(resolve => hostWs.once('message', resolve)),
      new Promise(resolve => guestWs.once('message', resolve))
    ]);

    // Guest tries to move on host's turn
    guestWs.send(JSON.stringify({
      type: 'game_move',
      payload: {
        moveType: 'place_chip',
        cardId: 'spades-3',
        position: { row: 1, col: 1 }
      },
      timestamp: Date.now()
    }));

    const error: any = await new Promise(resolve => {
      guestWs.once('message', (data) => {
        resolve(JSON.parse(data.toString()));
      });
    });

    expect(error.type).toBe('error');
    expect(error.payload.code).toBe('NOT_YOUR_TURN');
  });

  it('should handle player disconnection gracefully', async () => {
    // Setup game
    hostWs = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => hostWs.once('open', resolve));

    hostWs.send(JSON.stringify({
      type: 'create_game',
      payload: { playerName: 'Alice' },
      timestamp: Date.now()
    }));

    const created: any = await new Promise(resolve => {
      hostWs.once('message', (data) => resolve(JSON.parse(data.toString())));
    });
    const gameCode = created.payload.gameCode;

    guestWs = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => guestWs.once('open', resolve));

    guestWs.send(JSON.stringify({
      type: 'join_game',
      payload: { gameCode, playerName: 'Bob' },
      timestamp: Date.now()
    }));

    await Promise.all([
      new Promise(resolve => guestWs.once('message', resolve)),
      new Promise(resolve => hostWs.once('message', resolve))
    ]);

    // Disconnect guest
    guestWs.close();
    await new Promise(resolve => setTimeout(resolve, 100));

    // Host should still be able to send messages without crashing server
    hostWs.send(JSON.stringify({
      type: 'start_game',
      payload: {},
      timestamp: Date.now()
    }));

    // Should receive game_started (even though guest disconnected)
    const started: any = await new Promise(resolve => {
      hostWs.once('message', (data) => resolve(JSON.parse(data.toString())));
    });

    expect(started.type).toBe('game_started');
  });

  it('should handle multiple games simultaneously', async () => {
    // Create first game
    const host1 = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => host1.once('open', resolve));

    host1.send(JSON.stringify({
      type: 'create_game',
      payload: { playerName: 'Alice' },
      timestamp: Date.now()
    }));

    const game1: any = await new Promise(resolve => {
      host1.once('message', (data) => resolve(JSON.parse(data.toString())));
    });
    const gameCode1 = game1.payload.gameCode;

    // Create second game
    const host2 = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => host2.once('open', resolve));

    host2.send(JSON.stringify({
      type: 'create_game',
      payload: { playerName: 'Charlie' },
      timestamp: Date.now()
    }));

    const game2: any = await new Promise(resolve => {
      host2.once('message', (data) => resolve(JSON.parse(data.toString())));
    });
    const gameCode2 = game2.payload.gameCode;

    // Verify different game codes
    expect(gameCode1).not.toBe(gameCode2);

    // Guest joins first game
    const guest1 = new WebSocket('ws://localhost:3000');
    await new Promise(resolve => guest1.once('open', resolve));

    guest1.send(JSON.stringify({
      type: 'join_game',
      payload: { gameCode: gameCode1, playerName: 'Bob' },
      timestamp: Date.now()
    }));

    const joined1: any = await new Promise(resolve => {
      guest1.once('message', (data) => resolve(JSON.parse(data.toString())));
    });

    expect(joined1.type).toBe('player_joined');

    // Clean up
    host1.close();
    host2.close();
    guest1.close();
  });
});
