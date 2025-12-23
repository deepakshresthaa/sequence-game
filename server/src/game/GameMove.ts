/**
 * GameMove
 *
 * Represents a single game action (place chip, remove chip, discard dead card).
 * Based on data-model.md specifications.
 *
 * Move Types:
 * - place_chip: Standard move placing own chip on board
 * - remove_chip: One-Eyed Jack removing opponent's chip
 * - discard_dead: Discard dead card and draw new one
 */

export type MoveType = 'place_chip' | 'remove_chip' | 'discard_dead';

export interface GameMove {
  sequenceNumber: number;                    // Auto-incrementing move counter per game
  playerIndex: 0 | 1;                        // Player who made the move
  moveType: MoveType;                        // Type of action
  cardId: string;                            // Card used for this move
  position: { row: number; col: number } | null;  // Board position (null for discard)
  timestamp: number;                         // Unix timestamp (ms) when move made
}

/**
 * Create a new GameMove
 */
export function createGameMove(
  sequenceNumber: number,
  playerIndex: 0 | 1,
  moveType: MoveType,
  cardId: string,
  position: { row: number; col: number } | null,
  timestamp: number = Date.now()
): GameMove {
  return {
    sequenceNumber,
    playerIndex,
    moveType,
    cardId,
    position,
    timestamp
  };
}

/**
 * Validate GameMove structure (format validation only, not game rules)
 */
export function isValidGameMoveFormat(move: any): move is GameMove {
  if (!move || typeof move !== 'object') return false;

  // Check required fields
  if (typeof move.sequenceNumber !== 'number' || move.sequenceNumber < 1) return false;
  if (move.playerIndex !== 0 && move.playerIndex !== 1) return false;
  if (!['place_chip', 'remove_chip', 'discard_dead'].includes(move.moveType)) return false;
  if (typeof move.cardId !== 'string' || !move.cardId) return false;
  if (typeof move.timestamp !== 'number') return false;

  // Check position field
  if (move.moveType === 'discard_dead') {
    // Discard must have null position
    if (move.position !== null) return false;
  } else {
    // place_chip and remove_chip must have valid position
    if (!move.position || typeof move.position !== 'object') return false;
    if (typeof move.position.row !== 'number' || move.position.row < 0 || move.position.row > 9) return false;
    if (typeof move.position.col !== 'number' || move.position.col < 0 || move.position.col > 9) return false;
  }

  return true;
}
