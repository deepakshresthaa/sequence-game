/**
 * GameState Module
 * Centralized game state management for the Sequence game
 */

import type { Board } from './Board';
import type { Player } from './Player';
import type { Card } from './Card';
import type { TurnManager } from '../rules/TurnManager';
import type { ChipColor } from '../utils/Constants';

/**
 * Complete game state
 */
export interface GameState {
  readonly players: Player[];
  readonly board: Board;
  readonly turnManager: TurnManager;
  readonly remainingDeck: Card[];
  readonly selectedCardId: string | null;
  readonly winner: ChipColor | null;
}

/**
 * Create initial game state
 * @param players Array of players
 * @param board Game board
 * @param turnManager Turn manager
 * @param remainingDeck Cards remaining in deck
 * @returns New GameState instance
 */
export function createGameState(
  players: Player[],
  board: Board,
  turnManager: TurnManager,
  remainingDeck: Card[]
): GameState {
  return {
    players,
    board,
    turnManager,
    remainingDeck,
    selectedCardId: null,
    winner: null,
  };
}

/**
 * Set the selected card ID
 * @param gameState Current game state
 * @param cardId Card ID to select
 * @returns New GameState with selected card
 */
export function setSelectedCard(gameState: GameState, cardId: string): GameState {
  return {
    ...gameState,
    selectedCardId: cardId,
  };
}

/**
 * Clear the selected card
 * @param gameState Current game state
 * @returns New GameState with no selected card
 */
export function clearSelectedCard(gameState: GameState): GameState {
  return {
    ...gameState,
    selectedCardId: null,
  };
}

/**
 * Set the winner
 * @param gameState Current game state
 * @param winner Winning player color
 * @returns New GameState with winner set
 */
export function setWinner(gameState: GameState, winner: ChipColor): GameState {
  return {
    ...gameState,
    winner,
  };
}

/**
 * Update the board
 * @param gameState Current game state
 * @param board New board state
 * @returns New GameState with updated board
 */
export function updateBoard(gameState: GameState, board: Board): GameState {
  return {
    ...gameState,
    board,
  };
}

/**
 * Update players
 * @param gameState Current game state
 * @param players New players array
 * @returns New GameState with updated players
 */
export function updatePlayers(gameState: GameState, players: Player[]): GameState {
  return {
    ...gameState,
    players,
  };
}

/**
 * Update turn manager
 * @param gameState Current game state
 * @param turnManager New turn manager state
 * @returns New GameState with updated turn manager
 */
export function updateTurnManager(gameState: GameState, turnManager: TurnManager): GameState {
  return {
    ...gameState,
    turnManager,
  };
}

/**
 * Update remaining deck
 * @param gameState Current game state
 * @param remainingDeck New deck array
 * @returns New GameState with updated deck
 */
export function updateRemainingDeck(gameState: GameState, remainingDeck: Card[]): GameState {
  return {
    ...gameState,
    remainingDeck,
  };
}

/**
 * Get current player
 * @param gameState Current game state
 * @returns Current player
 */
export function getCurrentPlayer(gameState: GameState): Player {
  return gameState.players[gameState.turnManager.currentPlayer];
}
