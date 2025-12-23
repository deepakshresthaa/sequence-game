/**
 * Unit Tests for SequenceDetector Module
 * Following TDD methodology: Write tests first, then implement
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createBoard, setChip } from '../../src/game/Board';
import { detectSequences } from '../../src/game/SequenceDetector';
import type { Board } from '../../src/game/Board';

describe('Horizontal Sequence Detection', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should detect 5 chips in a row horizontally', () => {
    // Place 5 blue chips in a row
    for (let col = 0; col < 5; col++) {
      board = setChip(board, 1, col, 'blue');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(1);
    expect(sequences[0].player).toBe('blue');
    expect(sequences[0].positions).toHaveLength(5);
  });

  it('should detect multiple horizontal sequences', () => {
    // First sequence
    for (let col = 0; col < 5; col++) {
      board = setChip(board, 1, col, 'blue');
    }

    // Second sequence
    for (let col = 2; col < 7; col++) {
      board = setChip(board, 5, col, 'green');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(2);
  });

  it('should not detect 4 chips in a row', () => {
    for (let col = 0; col < 4; col++) {
      board = setChip(board, 1, col, 'blue');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(0);
  });

  it('should not detect broken sequence', () => {
    board = setChip(board, 1, 0, 'blue');
    board = setChip(board, 1, 1, 'blue');
    board = setChip(board, 1, 2, 'green'); // Different color breaks it
    board = setChip(board, 1, 3, 'blue');
    board = setChip(board, 1, 4, 'blue');

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(0);
  });
});

describe('Vertical Sequence Detection', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should detect 5 chips in a column vertically', () => {
    for (let row = 0; row < 5; row++) {
      board = setChip(board, row, 3, 'blue');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(1);
    expect(sequences[0].player).toBe('blue');
    expect(sequences[0].positions).toHaveLength(5);
  });

  it('should detect vertical and horizontal sequences together', () => {
    // Horizontal
    for (let col = 0; col < 5; col++) {
      board = setChip(board, 1, col, 'blue');
    }

    // Vertical
    for (let row = 3; row < 8; row++) {
      board = setChip(board, row, 5, 'green');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(2);
  });
});

describe('Diagonal Sequence Detection (Down-Right)', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should detect 5 chips diagonally (top-left to bottom-right)', () => {
    for (let i = 0; i < 5; i++) {
      board = setChip(board, i, i, 'blue');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(1);
    expect(sequences[0].player).toBe('blue');
  });

  it('should detect diagonal starting at any position', () => {
    for (let i = 0; i < 5; i++) {
      board = setChip(board, 2 + i, 3 + i, 'green');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(1);
  });
});

describe('Diagonal Sequence Detection (Down-Left)', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should detect 5 chips diagonally (top-right to bottom-left)', () => {
    for (let i = 0; i < 5; i++) {
      board = setChip(board, i, 9 - i, 'blue');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(1);
    expect(sequences[0].player).toBe('blue');
  });

  it('should detect diagonal starting at any position', () => {
    for (let i = 0; i < 5; i++) {
      board = setChip(board, 2 + i, 7 - i, 'green');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(1);
  });
});

describe('Corner Space Handling in Sequences', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should allow corners as wildcards in sequences', () => {
    // Sequence using corner at (0,0)
    board = setChip(board, 0, 0, 'blue'); // Corner
    board = setChip(board, 1, 1, 'blue');
    board = setChip(board, 2, 2, 'blue');
    board = setChip(board, 3, 3, 'blue');
    board = setChip(board, 4, 4, 'blue');

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(1);
  });

  it('should count corner occupied by either player in sequence', () => {
    // Green player uses corner
    board = setChip(board, 0, 0, 'green'); // Corner

    // Blue builds sequence through same corner
    board = setChip(board, 0, 0, 'blue'); // Replaces on corner
    board = setChip(board, 1, 1, 'blue');
    board = setChip(board, 2, 2, 'blue');
    board = setChip(board, 3, 3, 'blue');
    board = setChip(board, 4, 4, 'blue');

    const sequences = detectSequences(board);

    expect(sequences.length).toBeGreaterThanOrEqual(1);
  });
});

describe('Overlapping Sequences', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should detect overlapping sequences as separate', () => {
    // Create a cross pattern with overlapping sequences
    // Horizontal: row 3, col 2-6
    for (let col = 2; col < 7; col++) {
      board = setChip(board, 3, col, 'blue');
    }

    // Vertical: col 4, row 1-5
    for (let row = 1; row < 6; row++) {
      board = setChip(board, row, 4, 'blue');
    }

    const sequences = detectSequences(board);

    // Should detect both the horizontal and vertical sequences
    expect(sequences.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Sequence Position Tracking', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should return correct positions for detected sequence', () => {
    for (let col = 2; col < 7; col++) {
      board = setChip(board, 3, col, 'blue');
    }

    const sequences = detectSequences(board);

    expect(sequences).toHaveLength(1);

    const positions = sequences[0].positions;
    expect(positions).toHaveLength(5);

    // Verify positions are correct
    positions.forEach((pos, idx) => {
      expect(pos.row).toBe(3);
      expect(pos.col).toBe(2 + idx);
    });
  });
});
