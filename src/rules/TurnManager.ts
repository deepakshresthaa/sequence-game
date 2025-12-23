/**
 * TurnManager Module
 * Manages turn state, player rotation, and turn phases
 */

/**
 * Turn phase during gameplay
 */
export type TurnPhase = 'select-card' | 'place-chip' | 'game-over';

/**
 * Turn manager state
 */
export interface TurnManager {
  readonly playerCount: number;
  readonly currentPlayer: number; // 0-indexed player ID
  readonly turnPhase: TurnPhase;
  readonly turnCount: number; // Total turns taken
}

/**
 * Create a new turn manager
 * @param playerCount Number of players in the game
 * @param startingPlayer Index of player who goes first (default 0)
 * @returns New TurnManager instance
 */
export function createTurnManager(
  playerCount: number,
  startingPlayer: number = 0
): TurnManager {
  return {
    playerCount,
    currentPlayer: startingPlayer,
    turnPhase: 'select-card',
    turnCount: 0,
  };
}

/**
 * Advance to the next player's turn
 * @param turnManager Current turn manager state
 * @returns New TurnManager with next player
 */
export function advanceTurn(turnManager: TurnManager): TurnManager {
  return {
    ...turnManager,
    currentPlayer: (turnManager.currentPlayer + 1) % turnManager.playerCount,
    turnPhase: 'select-card', // Reset to select-card phase
    turnCount: turnManager.turnCount + 1,
  };
}

/**
 * Get the current player index
 * @param turnManager Turn manager state
 * @returns Current player index (0-indexed)
 */
export function getCurrentPlayer(turnManager: TurnManager): number {
  return turnManager.currentPlayer;
}

/**
 * Get the current turn phase
 * @param turnManager Turn manager state
 * @returns Current turn phase
 */
export function getTurnPhase(turnManager: TurnManager): TurnPhase {
  return turnManager.turnPhase;
}

/**
 * Set the turn phase
 * @param turnManager Turn manager state
 * @param phase New turn phase
 * @returns New TurnManager with updated phase
 */
export function setTurnPhase(
  turnManager: TurnManager,
  phase: TurnPhase
): TurnManager {
  return {
    ...turnManager,
    turnPhase: phase,
  };
}

/**
 * Check if a player can act (is it their turn and game not over)
 * @param turnManager Turn manager state
 * @param playerIndex Player to check
 * @returns true if player can act, false otherwise
 */
export function canPlayerAct(
  turnManager: TurnManager,
  playerIndex: number
): boolean {
  if (turnManager.turnPhase === 'game-over') {
    return false;
  }
  return turnManager.currentPlayer === playerIndex;
}

/**
 * Get instruction text for current turn phase
 * @param turnManager Turn manager state
 * @returns Instruction text for current phase
 */
export function getTurnPhaseInstruction(turnManager: TurnManager): string {
  switch (turnManager.turnPhase) {
    case 'select-card':
      return 'Select a card from your hand';
    case 'place-chip':
      return 'Place your chip on the board';
    case 'game-over':
      return 'Game Over';
    default:
      return '';
  }
}
