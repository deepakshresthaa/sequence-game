/**
 * SequenceDetector Module
 * Detects 5-in-a-row sequences on the game board
 */

import type { Board } from './Board';
import type { ChipColor } from '../utils/Constants';
import { GRID_ROWS, GRID_COLS } from '../utils/Constants';

/**
 * Position in a sequence
 */
export interface SequencePosition {
  row: number;
  col: number;
}

/**
 * Detected sequence
 */
export interface Sequence {
  player: ChipColor;
  positions: SequencePosition[];
  direction: 'horizontal' | 'vertical' | 'diagonal-down' | 'diagonal-up';
}

/**
 * Detect all sequences on the board
 * @param board Game board
 * @returns Array of detected sequences
 */
export function detectSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  // Check all 4 directions
  sequences.push(...detectHorizontalSequences(board));
  sequences.push(...detectVerticalSequences(board));
  sequences.push(...detectDiagonalDownSequences(board));
  sequences.push(...detectDiagonalUpSequences(board));

  return sequences;
}

/**
 * Detect horizontal sequences (left to right)
 */
function detectHorizontalSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let startCol = 0; startCol <= GRID_COLS - 5; startCol++) {
      const sequence = checkSequence(board, row, startCol, 0, 1, 5);
      if (sequence) {
        sequences.push({ ...sequence, direction: 'horizontal' });
      }
    }
  }

  return sequences;
}

/**
 * Detect vertical sequences (top to bottom)
 */
function detectVerticalSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  for (let col = 0; col < GRID_COLS; col++) {
    for (let startRow = 0; startRow <= GRID_ROWS - 5; startRow++) {
      const sequence = checkSequence(board, startRow, col, 1, 0, 5);
      if (sequence) {
        sequences.push({ ...sequence, direction: 'vertical' });
      }
    }
  }

  return sequences;
}

/**
 * Detect diagonal sequences (top-left to bottom-right)
 */
function detectDiagonalDownSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  for (let row = 0; row <= GRID_ROWS - 5; row++) {
    for (let col = 0; col <= GRID_COLS - 5; col++) {
      const sequence = checkSequence(board, row, col, 1, 1, 5);
      if (sequence) {
        sequences.push({ ...sequence, direction: 'diagonal-down' });
      }
    }
  }

  return sequences;
}

/**
 * Detect diagonal sequences (top-right to bottom-left)
 */
function detectDiagonalUpSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  for (let row = 0; row <= GRID_ROWS - 5; row++) {
    for (let col = 4; col < GRID_COLS; col++) {
      const sequence = checkSequence(board, row, col, 1, -1, 5);
      if (sequence) {
        sequences.push({ ...sequence, direction: 'diagonal-up' });
      }
    }
  }

  return sequences;
}

/**
 * Check if there's a sequence starting at a position in a given direction
 * @param board Game board
 * @param startRow Starting row
 * @param startCol Starting column
 * @param rowDelta Row direction (0, 1, or -1)
 * @param colDelta Column direction (0, 1, or -1)
 * @param length Required sequence length (5)
 * @returns Sequence if found, null otherwise
 */
function checkSequence(
  board: Board,
  startRow: number,
  startCol: number,
  rowDelta: number,
  colDelta: number,
  length: number
): Omit<Sequence, 'direction'> | null {
  const positions: SequencePosition[] = [];
  let player: ChipColor | null = null;

  for (let i = 0; i < length; i++) {
    const row = startRow + i * rowDelta;
    const col = startCol + i * colDelta;

    // Check bounds
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
      return null;
    }

    const position = board.positions[row][col];

    // No chip at this position
    if (!position.chip) {
      return null;
    }

    // First chip sets the player color
    if (player === null) {
      player = position.chip;
    }

    // Different player's chip or corner - breaks sequence
    // (Corners count as wildcards but must match the player using them)
    if (position.chip !== player && !position.isCorner) {
      return null;
    }

    positions.push({ row, col });
  }

  if (player === null) {
    return null;
  }

  return {
    player,
    positions,
  };
}

/**
 * Check if a player has won (2 sequences)
 * @param sequences All detected sequences
 * @param player Player to check
 * @returns true if player has 2 or more sequences
 */
export function hasWon(sequences: Sequence[], player: ChipColor): boolean {
  const playerSequences = sequences.filter(seq => seq.player === player);
  return playerSequences.length >= 2;
}

/**
 * Get the winner if there is one
 * @param sequences All detected sequences
 * @returns Winning player or null
 */
export function getWinner(sequences: Sequence[]): ChipColor | null {
  if (hasWon(sequences, 'blue')) return 'blue';
  if (hasWon(sequences, 'green')) return 'green';
  return null;
}
