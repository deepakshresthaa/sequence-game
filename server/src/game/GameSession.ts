import type { PlayerConnection } from './PlayerConnection.js';
import type { GameState } from '../types/messages.js';

/**
 * GameSession Entity
 *
 * Represents an active or pending multiplayer game session.
 * Based on data-model.md specification.
 *
 * State Transitions:
 * - waiting → active: Host clicks "Start Game" with both players present
 * - active → completed: Player achieves 2 sequences or opponent forfeits
 * - active → abandoned: No activity for 1 hour
 * - waiting → abandoned: No guest joins within 24 hours
 */

export type GameStatus = 'waiting' | 'active' | 'completed' | 'abandoned';

export interface GameSession {
  gameCode: string; // Unique 6-character alphanumeric identifier
  status: GameStatus; // Current game lifecycle state
  host: PlayerConnection; // Player who created the game (always playerIndex 0)
  guest: PlayerConnection | null; // Second player (null until joined, always playerIndex 1)
  gameState: GameState; // Current board state (reused from 001-game-interface)
  currentTurn: 0 | 1; // Index of player whose turn it is
  createdAt: number; // Unix timestamp (ms) when game created
  lastActivity: number; // Unix timestamp (ms) of last action
  startedAt: number | null; // Unix timestamp when game started (null until active)
  completedAt: number | null; // Unix timestamp when game ended (null until completed)
  winner: 0 | 1 | null; // Player index who won, or null
}

/**
 * Create a new GameSession in waiting state
 */
export function createGameSession(
  gameCode: string,
  host: PlayerConnection,
  initialGameState: GameState
): GameSession {
  const now = Date.now();

  return {
    gameCode,
    status: 'waiting',
    host,
    guest: null,
    gameState: initialGameState,
    currentTurn: 0,
    createdAt: now,
    lastActivity: now,
    startedAt: null,
    completedAt: null,
    winner: null
  };
}

/**
 * Validation: Game code must match format
 */
export function isValidGameCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code);
}

/**
 * Check if game is in progress
 */
export function isGameInProgress(session: GameSession): boolean {
  return session.status === 'active';
}

/**
 * Check if game is waiting for players
 */
export function isGameWaiting(session: GameSession): boolean {
  return session.status === 'waiting';
}

/**
 * Check if game is full (has 2 players)
 */
export function isGameFull(session: GameSession): boolean {
  return session.guest !== null;
}

/**
 * Check if game can be started
 */
export function canStartGame(session: GameSession): boolean {
  return session.status === 'waiting' && session.guest !== null;
}
