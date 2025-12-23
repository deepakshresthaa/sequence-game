/**
 * SequenceDetector - Server Side
 *
 * Simplified sequence detection for determining game winners.
 * MVP: Tracks sequences count per player based on game state.
 */

export type ChipColor = 'blue' | 'green';

export interface BoardPosition {
  chip: ChipColor | null;
  isFreeSpace?: boolean;
}

export type Board = BoardPosition[][];

export interface Sequence {
  player: ChipColor;
  positions: { row: number; col: number }[];
}

const GRID_ROWS = 10;
const GRID_COLS = 10;

/**
 * Count sequences for a specific player
 */
export function countPlayerSequences(board: Board, player: ChipColor): number {
  const sequences = detectSequences(board);
  return sequences.filter(seq => seq.player === player).length;
}

/**
 * Check if a player has won (2 or more sequences)
 */
export function hasPlayerWon(board: Board, player: ChipColor): boolean {
  return countPlayerSequences(board, player) >= 2;
}

/**
 * Get winner if any player has 2+ sequences
 */
export function getWinner(board: Board): ChipColor | null {
  if (hasPlayerWon(board, 'blue')) return 'blue';
  if (hasPlayerWon(board, 'green')) return 'green';
  return null;
}

/**
 * Detect all sequences on the board
 */
function detectSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  // Check all 4 directions
  sequences.push(...detectHorizontalSequences(board));
  sequences.push(...detectVerticalSequences(board));
  sequences.push(...detectDiagonalDownSequences(board));
  sequences.push(...detectDiagonalUpSequences(board));

  return sequences;
}

/**
 * Detect horizontal sequences
 */
function detectHorizontalSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let startCol = 0; startCol <= GRID_COLS - 5; startCol++) {
      const sequence = checkSequence(board, row, startCol, 0, 1);
      if (sequence) {
        sequences.push(sequence);
      }
    }
  }

  return sequences;
}

/**
 * Detect vertical sequences
 */
function detectVerticalSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  for (let col = 0; col < GRID_COLS; col++) {
    for (let startRow = 0; startRow <= GRID_ROWS - 5; startRow++) {
      const sequence = checkSequence(board, startRow, col, 1, 0);
      if (sequence) {
        sequences.push(sequence);
      }
    }
  }

  return sequences;
}

/**
 * Detect diagonal down sequences
 */
function detectDiagonalDownSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  for (let row = 0; row <= GRID_ROWS - 5; row++) {
    for (let col = 0; col <= GRID_COLS - 5; col++) {
      const sequence = checkSequence(board, row, col, 1, 1);
      if (sequence) {
        sequences.push(sequence);
      }
    }
  }

  return sequences;
}

/**
 * Detect diagonal up sequences
 */
function detectDiagonalUpSequences(board: Board): Sequence[] {
  const sequences: Sequence[] = [];

  for (let row = 4; row < GRID_ROWS; row++) {
    for (let col = 0; col <= GRID_COLS - 5; col++) {
      const sequence = checkSequence(board, row, col, -1, 1);
      if (sequence) {
        sequences.push(sequence);
      }
    }
  }

  return sequences;
}

/**
 * Check for a sequence starting at a position
 */
function checkSequence(
  board: Board,
  startRow: number,
  startCol: number,
  rowDelta: number,
  colDelta: number
): Sequence | null {
  const positions: { row: number; col: number }[] = [];
  let player: ChipColor | null = null;

  for (let i = 0; i < 5; i++) {
    const row = startRow + i * rowDelta;
    const col = startCol + i * colDelta;

    const position = board[row][col];

    // Skip free spaces (they count as wildcards)
    if (position.isFreeSpace) {
      positions.push({ row, col });
      continue;
    }

    // First chip sets the player
    if (player === null && position.chip) {
      player = position.chip;
      positions.push({ row, col });
      continue;
    }

    // Check if chip matches
    if (position.chip === player) {
      positions.push({ row, col });
    } else {
      // Sequence broken
      return null;
    }
  }

  // Valid sequence only if we have a player
  if (player) {
    return { player, positions };
  }

  return null;
}
