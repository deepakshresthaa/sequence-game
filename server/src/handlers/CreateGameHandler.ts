import type { WebSocket } from 'ws';
import crypto from 'node:crypto';
import type { AnyClientMessage, CreateGamePayload } from '../types/messages.js';
import { gameCodeGenerator } from '../game/GameCodeGenerator.js';
import { sessionManager } from '../game/SessionManager.js';
import { connectionManager } from '../network/ConnectionManager.js';
import { createGameSession } from '../game/GameSession.js';
import { createPlayerConnection, isValidPlayerName } from '../game/PlayerConnection.js';
import { createErrorMessage } from '../utils/errors.js';
import type { GameState } from '../types/messages.js';

/**
 * CreateGameHandler
 *
 * Handles create_game messages from clients.
 *
 * Flow:
 * 1. Validate player name (1-20 chars, alphanumeric + spaces)
 * 2. Generate unique game code (6-char alphanumeric)
 * 3. Generate session token (UUID v4)
 * 4. Create GameSession in 'waiting' status
 * 5. Store session in SessionManager
 * 6. Register connection in ConnectionManager
 * 7. Send game_created response with game code and token
 *
 * Based on contracts/websocket-api.md and data-model.md
 */

export async function handleCreateGame(ws: WebSocket, message: AnyClientMessage): Promise<void> {
  // Type narrowing
  if (message.type !== 'create_game') {
    console.error('Invalid message type passed to CreateGameHandler');
    return;
  }

  const payload = message.payload as CreateGamePayload;
  try {
    const { playerName } = payload;

    // Validate player name
    if (!isValidPlayerName(playerName)) {
      const errorMsg = createErrorMessage('INVALID_MESSAGE_FORMAT', {
        field: 'playerName',
        requirement: '1-20 characters, alphanumeric + spaces only'
      });
      ws.send(JSON.stringify(errorMsg));
      return;
    }

    // Generate unique game code
    const gameCode = gameCodeGenerator.generate();

    // Generate session token for reconnection
    const sessionToken = crypto.randomUUID();

    // Get client IP for rate limiting (future)
    const ipAddress = (ws as any)._socket?.remoteAddress;

    // Create player connection
    const host = createPlayerConnection(sessionToken, playerName.trim(), 0, ws, ipAddress);

    // Create initial game state (empty for now, will be initialized on start)
    const initialGameState: GameState = {
      board: [],
      players: [
        { name: playerName.trim(), hand: [], sequences: 0 },
        { name: 'Waiting...', hand: [], sequences: 0 }
      ],
      currentTurn: 0
    };

    // Create game session
    const session = createGameSession(gameCode, host, initialGameState);

    // Store session
    sessionManager.create(session);

    // Register connection
    connectionManager.register(ws, host);

    console.log(`Game created: ${gameCode} by ${playerName} (token: ${sessionToken})`);

    // Send game_created response
    const response = {
      type: 'game_created',
      payload: {
        gameCode,
        sessionToken,
        playerIndex: 0 as const,
        playerName: playerName.trim()
      },
      timestamp: Date.now()
    };

    ws.send(JSON.stringify(response));

  } catch (error) {
    console.error('Error creating game:', error);

    const errorMsg = createErrorMessage('SERVER_ERROR', {
      message: error instanceof Error ? error.message : 'Unknown error'
    });
    ws.send(JSON.stringify(errorMsg));
  }
}
