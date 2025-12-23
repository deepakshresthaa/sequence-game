import type { WebSocket } from 'ws';
import type { AnyClientMessage } from '../types/messages.js';
import { sessionManager } from '../game/SessionManager.js';
import { connectionManager } from '../network/ConnectionManager.js';
import { createErrorMessage } from '../utils/errors.js';
import { initializeGameCards } from '../game/CardDealer.js';

/**
 * StartGameHandler
 *
 * Handles start_game messages from host.
 *
 * Contract: contracts/websocket-api.md
 * - Validates only host can start game
 * - Validates both players are present
 * - Validates game is in 'waiting' status
 * - Initializes game state (board, deal cards)
 * - Sends game_started to both players
 *
 * Errors:
 * - NOT_HOST: Guest tried to start game
 * - WAITING_FOR_PLAYERS: Only one player present
 * - GAME_ALREADY_STARTED: Game already in progress
 * - NOT_CONNECTED: Player not in any game
 */

export async function handleStartGame(ws: WebSocket, message: AnyClientMessage): Promise<void> {
  // Type guard
  if (message.type !== 'start_game') return;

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

  // Validate only host can start
  if (player.playerIndex !== 0) {
    const errorMsg = createErrorMessage('NOT_HOST', {
      message: 'Only the host can start the game'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Validate both players are present
  if (!session.guest) {
    const errorMsg = createErrorMessage('WAITING_FOR_PLAYERS', {
      message: 'Waiting for second player to join'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Validate game is in waiting status
  if (session.status !== 'waiting') {
    const errorMsg = createErrorMessage('GAME_ALREADY_STARTED', {
      message: 'Game has already started'
    });
    ws.send(JSON.stringify(errorMsg));
    return;
  }

  // Initialize game state
  // For MVP, we'll create a basic structure that the frontend will initialize properly
  // The frontend already has the full game logic (Board, Card, Player from Phase 1)
  const gameState = initializeGameState(
    session.host.playerName,
    session.guest.playerName
  );

  // Update session
  session.status = 'active';
  session.startedAt = Date.now();
  session.gameState = gameState;
  session.currentTurn = 0; // Host starts
  session.lastActivity = Date.now();

  sessionManager.update(session);

  // Send game_started to host
  const hostResponse = {
    type: 'game_started',
    payload: {
      gameState: gameState,
      yourPlayerIndex: 0
    },
    timestamp: Date.now()
  };

  if (session.host.websocket && session.host.connectionStatus === 'connected') {
    session.host.websocket.send(JSON.stringify(hostResponse));
  }

  // Send game_started to guest
  const guestResponse = {
    type: 'game_started',
    payload: {
      gameState: gameState,
      yourPlayerIndex: 1
    },
    timestamp: Date.now()
  };

  if (session.guest.websocket && session.guest.connectionStatus === 'connected') {
    session.guest.websocket.send(JSON.stringify(guestResponse));
  }

  console.log(`Game ${session.gameCode} started by ${session.host.playerName}`);
}

/**
 * Initialize game state with server-side card dealing
 *
 * Shuffles deck and deals cards on the server to ensure both players
 * have the same game state. This fixes the "different decks" bug where
 * each client was shuffling independently.
 */
function initializeGameState(player1Name: string, player2Name: string): any {
  // Shuffle and deal cards on the server
  const { player1Hand, player2Hand, remainingDeck } = initializeGameCards();

  return {
    board: [], // Frontend will call createBoard()
    players: [
      {
        name: player1Name,
        hand: player1Hand, // Server-dealt cards
        sequences: 0
      },
      {
        name: player2Name,
        hand: player2Hand, // Server-dealt cards
        sequences: 0
      }
    ],
    deck: remainingDeck, // Remaining deck for drawing cards
    currentTurn: 0
  };
}
