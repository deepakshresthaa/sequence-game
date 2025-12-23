/**
 * Board Module
 * Handles game board state, position management, and chip placement
 */

import { getCardAtPosition, isCornerPosition } from '../utils/BoardLayout';
import { GRID_ROWS, GRID_COLS, type ChipColor } from '../utils/Constants';

/**
 * BoardPosition interface representing a single position on the game board
 */
export interface BoardPosition {
  row: number;
  col: number;
  cardId: string | null; // null for corner positions
  chip: ChipColor | null; // null if no chip placed
  isCorner: boolean; // true if this is a corner free space
  isPartOfSequence: boolean; // true if chip is part of a completed sequence
}

/**
 * Board interface representing the game board state
 */
export interface Board {
  positions: BoardPosition[][];
}

/**
 * Create a new game board with initial state
 * @returns Board with 10x10 positions, all chips null
 */
export function createBoard(): Board {
  const positions: BoardPosition[][] = [];

  for (let row = 0; row < GRID_ROWS; row++) {
    const rowPositions: BoardPosition[] = [];

    for (let col = 0; col < GRID_COLS; col++) {
      const isCorner = isCornerPosition(row, col);
      rowPositions.push({
        row,
        col,
        cardId: getCardAtPosition(row, col),
        chip: null,
        isCorner,
        isPartOfSequence: false,
      });
    }

    positions.push(rowPositions);
  }

  return { positions };
}

/**
 * Get position at specific row and column
 * @param board Game board
 * @param row Row index (0-9)
 * @param col Column index (0-9)
 * @returns BoardPosition at specified location
 * @throws Error if position is invalid
 */
export function getPosition(board: Board, row: number, col: number): BoardPosition {
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
    throw new Error(`Invalid position: row=${row}, col=${col}`);
  }

  return board.positions[row][col];
}

/**
 * Place a chip at a specific position
 * @param board Game board
 * @param row Row index (0-9)
 * @param col Column index (0-9)
 * @param color Chip color to place
 * @returns New board with chip placed (immutable)
 */
export function setChip(board: Board, row: number, col: number, color: ChipColor): Board {
  // Validate position
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
    throw new Error(`Invalid position: row=${row}, col=${col}`);
  }

  // Create deep copy of board
  const newPositions = board.positions.map((rowArray, r) =>
    rowArray.map((pos, c) => {
      if (r === row && c === col) {
        return { ...pos, chip: color };
      }
      return { ...pos };
    })
  );

  return { positions: newPositions };
}

/**
 * Remove chip from a specific position
 * @param board Game board
 * @param row Row index (0-9)
 * @param col Column index (0-9)
 * @returns New board with chip removed (immutable)
 */
export function removeChip(board: Board, row: number, col: number): Board {
  // Validate position
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) {
    throw new Error(`Invalid position: row=${row}, col=${col}`);
  }

  // Create deep copy of board
  const newPositions = board.positions.map((rowArray, r) =>
    rowArray.map((pos, c) => {
      if (r === row && c === col) {
        return { ...pos, chip: null };
      }
      return { ...pos };
    })
  );

  return { positions: newPositions };
}

/**
 * Check if a position is a corner (free space)
 * @param board Game board
 * @param row Row index (0-9)
 * @param col Column index (0-9)
 * @returns true if position is a corner
 */
export function isCorner(board: Board, row: number, col: number): boolean {
  return isCornerPosition(row, col);
}
