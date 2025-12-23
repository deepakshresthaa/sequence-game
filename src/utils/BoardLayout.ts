/**
 * Board Layout Configuration
 * Official Sequence board card positions (10x10 grid)
 *
 * Each card (except Jacks) appears exactly twice on the board.
 * Corner positions are FREE spaces (available to all players).
 * Jacks are wild/removal cards and don't have fixed board positions.
 */

import { GRID_ROWS, GRID_COLS } from './Constants';

/**
 * Official Sequence board layout
 * null = corner (free space)
 * Card IDs in format: "suit-rank" (e.g., "hearts-A", "clubs-10")
 *
 * This layout matches the official Sequence board game.
 * Each non-Jack card appears exactly twice.
 */
const BOARD_LAYOUT: (string | null)[][] = [
  // Row 0
  [null, 'spades-2', 'spades-3', 'spades-4', 'spades-5', 'spades-6', 'spades-7', 'spades-8', 'spades-9', null],

  // Row 1
  ['clubs-6', 'clubs-5', 'clubs-4', 'clubs-3', 'clubs-2', 'hearts-A', 'hearts-K', 'hearts-Q', 'hearts-10', 'spades-10'],

  // Row 2
  ['clubs-7', 'spades-A', 'diamonds-2', 'diamonds-3', 'diamonds-4', 'diamonds-5', 'diamonds-6', 'diamonds-7', 'hearts-9', 'spades-Q'],

  // Row 3
  ['clubs-8', 'spades-K', 'clubs-6', 'clubs-5', 'clubs-4', 'clubs-3', 'clubs-2', 'diamonds-8', 'hearts-8', 'spades-K'],

  // Row 4
  ['clubs-9', 'spades-Q', 'clubs-7', 'hearts-6', 'hearts-5', 'hearts-4', 'hearts-A', 'diamonds-9', 'hearts-7', 'spades-A'],

  // Row 5
  ['clubs-10', 'spades-10', 'clubs-8', 'hearts-7', 'hearts-2', 'hearts-3', 'hearts-K', 'diamonds-10', 'hearts-6', 'diamonds-A'],

  // Row 6
  ['clubs-Q', 'spades-9', 'clubs-9', 'hearts-8', 'hearts-9', 'hearts-10', 'hearts-Q', 'diamonds-Q', 'hearts-5', 'diamonds-K'],

  // Row 7
  ['clubs-K', 'spades-8', 'clubs-10', 'clubs-Q', 'clubs-K', 'clubs-A', 'diamonds-A', 'diamonds-K', 'hearts-4', 'diamonds-Q'],

  // Row 8
  ['clubs-A', 'spades-7', 'spades-6', 'spades-5', 'spades-4', 'spades-3', 'spades-2', 'hearts-2', 'hearts-3', 'diamonds-10'],

  // Row 9
  [null, 'diamonds-9', 'diamonds-8', 'diamonds-7', 'diamonds-6', 'diamonds-5', 'diamonds-4', 'diamonds-3', 'diamonds-2', null],
];

/**
 * Get the card ID at a specific board position
 * @param row Row index (0-9)
 * @param col Column index (0-9)
 * @returns Card ID (e.g., "hearts-A") or null for corners
 */
export function getCardAtPosition(row: number, col: number): string | null {
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
    throw new Error(`Invalid position: row=${row}, col=${col}`);
  }
  return BOARD_LAYOUT[row][col];
}

/**
 * Get all positions where a specific card appears on the board
 * @param cardId Card ID (e.g., "hearts-A")
 * @returns Array of positions [{row, col}, ...]
 */
export function getPositionsForCard(cardId: string): Array<{ row: number; col: number }> {
  const positions: Array<{ row: number; col: number }> = [];

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (BOARD_LAYOUT[row][col] === cardId) {
        positions.push({ row, col });
      }
    }
  }

  return positions;
}

/**
 * Check if a position is a corner (free space)
 * @param row Row index (0-9)
 * @param col Column index (0-9)
 * @returns true if position is a corner
 */
export function isCornerPosition(row: number, col: number): boolean {
  return (
    (row === 0 && col === 0) ||
    (row === 0 && col === 9) ||
    (row === 9 && col === 0) ||
    (row === 9 && col === 9)
  );
}

/**
 * Get the complete board layout (for testing/debugging)
 * @returns 10x10 array of card IDs
 */
export function getBoardLayout(): (string | null)[][] {
  // Return a deep copy to prevent mutation
  return BOARD_LAYOUT.map(row => [...row]);
}
