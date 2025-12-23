import type { WebSocket } from 'ws';
import crypto from 'node:crypto';
import type { AnyClientMessage, JoinGamePayload } from '../types/messages.js';
import { sessionManager } from '../game/SessionManager.js';
import { gameCodeGenerator } from '../game/GameCodeGenerator.js';
import { connectionManager } from '../network/ConnectionManager.js';
import { createPlayerConnection, isValidPlayerName } from '../game/PlayerConnection.js';
import { createErrorMessage } from '../utils/errors.js';

/**
 * JoinGameHandler
 *
 * Handles join_game messages from clients.
 *
 * Contract: contracts/websocket-api.md
 * - Validates game code format and existence
 * - Validates player name (1-20 chars, alphanumeric + spaces)
 * - Checks if game is full (max 2 players)
 * - Adds guest to session
 * - Registers guest connection
 * - Sends player_joined to both guest and host
 *
 * Errors:
 * - GAME_NOT_FOUND: Game code doesn't exist or expired
 * - GAME_FULL: Game already has 2 players
 * - INVALID_MESSAGE_FORMAT: Invalid player name or game code
 */

export async function handleJoinGame(ws: WebSocket, message: AnyClientMessage): Promise<void> {
  // Type guard
  if (message.type !== 'join_game') return;

  const payload = message.payload as JoinGamePayload;
  const { gameCode, playerName, sessionToken } = payload;

  console.log(`[JoinGame] Attempting to join game ${gameCode} as ${playerName}`);

  // Validate game code format
  if (!gameCodeGenerator.isValidFormat(gameCode)) {
    console.log(`[JoinGame] ERROR: Invalid game code format: ${gameCode}`);
    const errorMsg = createErrorMessage('INVALID_MESSAGE_FORMAT', {
      field: 'gameCode',
      requirement: '6-character alphanumeric code (A-Z, 0-9)'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }
  console.log(`[JoinGame] Game code format valid`);

  // Validate player name
  if (!isValidPlayerName(playerName)) {
    console.log(`[JoinGame] ERROR: Invalid player name: ${playerName}`);
    const errorMsg = createErrorMessage('INVALID_MESSAGE_FORMAT', {
      field: 'playerName',
      requirement: '1-20 characters, alphanumeric + spaces only'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }
  console.log(`[JoinGame] Player name valid`);

  // Find session by game code
  const session = sessionManager.findByCode(gameCode);

  if (!session) {
    console.log(`[JoinGame] ERROR: Game not found: ${gameCode}`);
    const errorMsg = createErrorMessage('GAME_NOT_FOUND', {
      gameCode,
      message: `Game ${gameCode} not found or has expired`
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }
  console.log(`[JoinGame] Found session: ${gameCode}, host: ${session.host.playerName}`);

  // Handle reconnection if sessionToken provided (must check BEFORE "game is full" check)
  if (sessionToken) {
    console.log(`[JoinGame] Session token provided: ${sessionToken}`);
    // Check if this token belongs to the host (reconnection)
    if (session.host.sessionToken === sessionToken) {
      console.log(`[JoinGame] Reconnecting host`);
      // Reconnect host
      session.host.websocket = ws;
      session.host.connectionStatus = 'connected';
      session.host.lastHeartbeat = Date.now();
      connectionManager.register(ws, session.host);

      const reconnectResponse = {
        type: 'game_state',
        payload: {
          gameCode: session.gameCode,
          gameState: session.gameState,
          playerIndex: 0,
          sessionToken: session.host.sessionToken
        },
        timestamp: Date.now()
      };
      ws.send(JSON.stringify(reconnectResponse));
      return;
    }

    // Check if this token belongs to a guest (reconnection)
    const guest = session.guest;
    if (guest && guest.sessionToken === sessionToken) {
      console.log(`[JoinGame] Reconnecting guest`);
      // Reconnect guest
      guest.websocket = ws;
      guest.connectionStatus = 'connected';
      guest.lastHeartbeat = Date.now();
      connectionManager.register(ws, guest);

      const reconnectResponse = {
        type: 'game_state',
        payload: {
          gameCode: session.gameCode,
          gameState: session.gameState,
          playerIndex: 1,
          sessionToken: guest.sessionToken
        },
        timestamp: Date.now()
      };
      ws.send(JSON.stringify(reconnectResponse));
      return;
    }
  }

  // Check if game is full (for new players, not reconnections)
  if (session.guest !== null) {
    console.log(`[JoinGame] ERROR: Game full: ${gameCode}`);
    const errorMsg = createErrorMessage('GAME_FULL', {
      gameCode,
      message: `Game ${gameCode} already has 2 players`
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }
  console.log(`[JoinGame] Game has space for guest`);

  console.log(`[JoinGame] Creating new guest player`);
  // Create new guest player
  const newSessionToken = crypto.randomUUID();
  const guest = createPlayerConnection(newSessionToken, playerName.trim(), 1, ws);

  // Add guest to session
  const updatedSession = sessionManager.addPlayerToSession(gameCode, guest);

  if (!updatedSession) {
    // This shouldn't happen, but handle it
    const errorMsg = createErrorMessage('GAME_NOT_FOUND', {
      gameCode,
      message: 'Failed to join game'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Register guest connection
  connectionManager.register(ws, guest);

  console.log(`[JoinGame] Player ${guest.playerName} joined game ${updatedSession.gameCode}`);

  // Send player_joined to guest
  const guestResponse = {
    type: 'player_joined',
    payload: {
      gameCode: updatedSession.gameCode,
      sessionToken: newSessionToken,
      playerIndex: 1,
      playerName: guest.playerName,
      opponentName: updatedSession.host.playerName
    },
    timestamp: Date.now()
  };
  ws.send(JSON.stringify(guestResponse));
  console.log(`[JoinGame] Sent player_joined to guest ${guest.playerName}`);

  // Send player_joined notification to host
  if (updatedSession.host.websocket && updatedSession.host.connectionStatus === 'connected') {
    const hostNotification = {
      type: 'player_joined',
      payload: {
        gameCode: updatedSession.gameCode,
        sessionToken: updatedSession.host.sessionToken,
        playerIndex: 0,
        playerName: guest.playerName, // Show the guest who joined
        opponentName: updatedSession.host.playerName // Host's own name
      },
      timestamp: Date.now()
    };
    updatedSession.host.websocket.send(JSON.stringify(hostNotification));
    console.log(`[JoinGame] Sent player_joined notification to host ${updatedSession.host.playerName}`);
  }
}
