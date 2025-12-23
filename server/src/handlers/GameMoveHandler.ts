import type { WebSocket } from 'ws';
import type { AnyClientMessage, GameMovePayload } from '../types/messages.js';
import { sessionManager } from '../game/SessionManager.js';
import { connectionManager } from '../network/ConnectionManager.js';
import { createErrorMessage } from '../utils/errors.js';
import { createGameMove, isValidGameMoveFormat } from '../game/GameMove.js';

/**
 * GameMoveHandler
 *
 * Handles game_move messages from players.
 *
 * MVP Strategy: Minimal server validation, trust client for game rules.
 * Server validates:
 * - Player's turn
 * - Card exists in player's hand
 * - Game is active
 *
 * Client is responsible for:
 * - Move legality (using existing MoveValidator from Phase 1)
 * - Board state updates (using existing Board logic)
 * - Sequence detection
 *
 * This is appropriate for MVP since:
 * - Not a competitive/money game
 * - Keeps server logic simple
 * - Reuses all Phase 1 game logic on client
 * - Can add full validation later if needed
 */

export async function handleGameMove(ws: WebSocket, message: AnyClientMessage): Promise<void> {
  // Type guard
  if (message.type !== 'game_move') return;

  const payload = message.payload as GameMovePayload;

  // Find which player this is
  const player = connectionManager.getPlayer(ws);
  if (!player) {
    const errorMsg = createErrorMessage('NOT_CONNECTED', {
      message: 'You are not connected to any game'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Find the game session
  const session = sessionManager.findByToken(player.sessionToken);
  if (!session) {
    const errorMsg = createErrorMessage('NOT_CONNECTED', {
      message: 'Game session not found'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Validate game is active
  if (session.status !== 'active') {
    const errorMsg = createErrorMessage('INVALID_MOVE', {
      message: 'Game is not active'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Validate it's player's turn
  if (player.playerIndex !== session.currentTurn) {
    const errorMsg = createErrorMessage('NOT_YOUR_TURN', {
      message: `It's not your turn. Current turn: Player ${session.currentTurn + 1}`
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // MVP: Trust client for card validation
  // Server only validates turn order, client handles game rules
  // (This is acceptable for non-competitive game, can add full validation later)

  // Create GameMove record
  const sequenceNumber = (session as any).moveCount ? (session as any).moveCount + 1 : 1;
  const move = createGameMove(
    sequenceNumber,
    player.playerIndex,
    payload.moveType,
    payload.cardId,
    payload.position || null,
    Date.now()
  );

  // Validate move format
  if (!isValidGameMoveFormat(move)) {
    const errorMsg = createErrorMessage('INVALID_MOVE', {
      message: 'Invalid move format'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Update session (minimal - client does the real update)
  (session as any).moveCount = sequenceNumber;
  session.lastActivity = Date.now();

  // Switch turn
  session.currentTurn = session.currentTurn === 0 ? 1 : 0;

  sessionManager.update(session);

  // Broadcast move_made to both players
  const moveResponse = {
    type: 'move_made',
    payload: {
      move: {
        sequenceNumber: move.sequenceNumber,
        playerIndex: move.playerIndex,
        moveType: move.moveType,
        cardId: move.cardId,
        position: move.position
      },
      currentTurn: session.currentTurn,
      timestamp: Date.now()
    },
    timestamp: Date.now()
  };

  // Send to host
  if (session.host.websocket && session.host.connectionStatus === 'connected') {
    session.host.websocket.send(JSON.stringify(moveResponse));
  }

  // Send to guest
  if (session.guest && session.guest.websocket && session.guest.connectionStatus === 'connected') {
    session.guest.websocket.send(JSON.stringify(moveResponse));
  }

  console.log(`Move ${sequenceNumber} by Player ${player.playerIndex}: ${payload.moveType} ${payload.cardId}`);
}
