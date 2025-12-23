import type { WebSocket } from 'ws';
import type { AnyClientMessage } from '../types/messages.js';
import { sessionManager } from '../game/SessionManager.js';
import { connectionManager } from '../network/ConnectionManager.js';
import { createErrorMessage } from '../utils/errors.js';

/**
 * GameEndHandler
 *
 * Handles game_end messages from clients when a winner is detected.
 *
 * MVP Strategy: Client detects winner locally (using existing SequenceDetector),
 * reports to server, server validates and broadcasts to both players.
 *
 * This approach:
 * - Keeps server logic simple (no board state tracking)
 * - Reuses existing Phase 1 sequence detection
 * - Provides server authority over game endings
 * - Prevents race conditions (only first report counts)
 */

export interface GameEndPayload {
  winner: 'blue' | 'green';
  winnerPlayerIndex: 0 | 1;
}

export async function handleGameEnd(ws: WebSocket, message: AnyClientMessage): Promise<void> {
  // Type guard
  if (message.type !== 'game_end') return;

  const payload = message.payload as GameEndPayload;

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

  // Validate game is active (not already completed)
  if (session.status !== 'active') {
    const errorMsg = createErrorMessage('INVALID_MOVE', {
      message: 'Game is not active or already ended'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Update session
  session.status = 'completed';
  session.completedAt = Date.now();
  session.winner = payload.winnerPlayerIndex;
  session.lastActivity = Date.now();

  sessionManager.update(session);

  // Broadcast game_ended to both players
  const gameEndedMessage = {
    type: 'game_ended',
    payload: {
      winner: payload.winner,
      winnerPlayerIndex: payload.winnerPlayerIndex,
      winnerName: payload.winnerPlayerIndex === 0 ? session.host.playerName : session.guest?.playerName,
      reason: 'sequences_completed'
    },
    timestamp: Date.now()
  };

  // Send to host
  if (session.host.websocket && session.host.connectionStatus === 'connected') {
    session.host.websocket.send(JSON.stringify(gameEndedMessage));
  }

  // Send to guest
  if (session.guest && session.guest.websocket && session.guest.connectionStatus === 'connected') {
    session.guest.websocket.send(JSON.stringify(gameEndedMessage));
  }

  console.log(`Game ${session.gameCode} ended. Winner: Player ${payload.winnerPlayerIndex} (${payload.winner})`);
}
