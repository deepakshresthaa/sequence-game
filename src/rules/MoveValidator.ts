/**
 * MoveValidator Module
 * Handles game move validation and valid position calculation
 */

import type { Board } from '../game/Board';
import type { ChipColor } from '../utils/Constants';
import { TWO_EYED_JACKS, ONE_EYED_JACKS } from '../utils/Constants';
import { GRID_ROWS, GRID_COLS } from '../utils/Constants';

/**
 * Position interface for valid moves
 */
export interface ValidPosition {
  row: number;
  col: number;
}

/**
 * Check if a card is a Two-Eyed Jack (wild card)
 * @param cardId Card ID to check
 * @returns true if card is a Two-Eyed Jack
 */
function isTwoEyedJack(cardId: string): boolean {
  return TWO_EYED_JACKS.includes(cardId as any);
}

/**
 * Check if a card is a One-Eyed Jack (removal card)
 * @param cardId Card ID to check
 * @returns true if card is a One-Eyed Jack
 */
function isOneEyedJack(cardId: string): boolean {
  return ONE_EYED_JACKS.includes(cardId as any);
}

/**
 * Check if position coordinates are valid
 * @param row Row index
 * @param col Column index
 * @returns true if position is within board bounds
 */
function isValidPosition(row: number, col: number): boolean {
  return row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS;
}

/**
 * Check if a chip can be placed at a specific position
 * @param board Game board
 * @param cardId Card ID being played
 * @param row Target row
 * @param col Target column
 * @param playerColor Player's chip color
 * @returns true if chip can be placed
 */
export function canPlaceChip(
  board: Board,
  cardId: string,
  row: number,
  col: number,
  playerColor: ChipColor
): boolean {
  // Validate position coordinates
  if (!isValidPosition(row, col)) {
    return false;
  }

  const position = board.positions[row][col];

  // One-Eyed Jack: Can only remove opponent chips
  if (isOneEyedJack(cardId)) {
    // Must have a chip present
    if (!position.chip) {
      return false;
    }
    // Cannot remove own chip
    if (position.chip === playerColor) {
      return false;
    }
    // Cannot remove chips from completed sequences (future implementation)
    if (position.isPartOfSequence) {
      return false;
    }
    return true;
  }

  // Cannot place on occupied position (except One-Eyed Jack handled above)
  if (position.chip !== null) {
    return false;
  }

  // Two-Eyed Jack: Can place on any empty position (including corners)
  if (isTwoEyedJack(cardId)) {
    return true;
  }

  // Corner positions: Can place with any card (free space)
  if (position.isCorner) {
    return true;
  }

  // Regular card: Must match the card at this position
  return position.cardId === cardId;
}

/**
 * Get all valid positions for a card
 * @param board Game board
 * @param cardId Card ID to find positions for
 * @param playerColor Optional player color (required for One-Eyed Jacks)
 * @returns Array of valid positions
 */
export function getValidPositions(
  board: Board,
  cardId: string,
  playerColor?: ChipColor
): ValidPosition[] {
  const validPositions: ValidPosition[] = [];

  // One-Eyed Jack: Find opponent chips (requires playerColor)
  if (isOneEyedJack(cardId)) {
    if (!playerColor) {
      return [];
    }

    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const position = board.positions[row][col];

        // Has opponent chip and not part of sequence
        if (position.chip && position.chip !== playerColor && !position.isPartOfSequence) {
          validPositions.push({ row, col });
        }
      }
    }
    return validPositions;
  }

  // Two-Eyed Jack: All empty positions (including corners)
  if (isTwoEyedJack(cardId)) {
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const position = board.positions[row][col];

        if (!position.chip) {
          validPositions.push({ row, col });
        }
      }
    }
    return validPositions;
  }

  // Special case: 'any-card' returns all empty corners
  // (Used to query available corner positions)
  if (cardId === 'any-card') {
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const position = board.positions[row][col];

        if (position.isCorner && !position.chip) {
          validPositions.push({ row, col });
        }
      }
    }
    return validPositions;
  }

  // Regular card: Find matching card positions only
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const position = board.positions[row][col];

      // Matching card position that's empty
      if (position.cardId === cardId && !position.chip) {
        validPositions.push({ row, col });
      }
    }
  }

  return validPositions;
}

/**
 * Check if a card is dead (all positions occupied)
 * A card is dead when both of its board positions are occupied
 * Jacks are never dead (they have special abilities)
 * @param board Game board
 * @param cardId Card ID to check
 * @returns true if card cannot be played
 */
export function isDeadCard(board: Board, cardId: string): boolean {
  // Jacks are never dead - they have special abilities
  if (isOneEyedJack(cardId) || isTwoEyedJack(cardId)) {
    return false;
  }

  // Find all positions where this card appears on the board
  const cardPositions: Array<{ row: number; col: number }> = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const position = board.positions[row][col];
      if (position.cardId === cardId && !position.isCorner) {
        cardPositions.push({ row, col });
      }
    }
  }

  // If card doesn't exist on board, it's not dead (it's invalid)
  if (cardPositions.length === 0) {
    return false;
  }

  // Check if all positions are occupied
  const allOccupied = cardPositions.every(pos => {
    return board.positions[pos.row][pos.col].chip !== null;
  });

  return allOccupied;
}
