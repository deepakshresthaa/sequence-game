/**
 * Unit Tests for Board Module
 * Following TDD methodology: Write tests first, then implement
 */

import { describe, it, expect } from 'vitest';
import { createBoard, getPosition, setChip, removeChip, isCorner } from '../../src/game/Board';
import type { Board, BoardPosition } from '../../src/game/Board';

describe('Board Creation', () => {
  it('should create a 10x10 board', () => {
    const board = createBoard();

    expect(board.positions).toHaveLength(10);
    expect(board.positions[0]).toHaveLength(10);
  });

  it('should initialize all positions with correct card IDs', () => {
    const board = createBoard();

    // Check corners are null
    expect(board.positions[0][0].cardId).toBeNull();
    expect(board.positions[0][9].cardId).toBeNull();
    expect(board.positions[9][0].cardId).toBeNull();
    expect(board.positions[9][9].cardId).toBeNull();

    // Check a known position (from BoardLayout)
    expect(board.positions[0][1].cardId).toBe('spades-2');
    expect(board.positions[1][0].cardId).toBe('clubs-6');
  });

  it('should initialize all positions with no chips', () => {
    const board = createBoard();

    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        expect(board.positions[row][col].chip).toBeNull();
      }
    }
  });

  it('should set row and col coordinates correctly', () => {
    const board = createBoard();

    expect(board.positions[3][5].row).toBe(3);
    expect(board.positions[3][5].col).toBe(5);
    expect(board.positions[7][2].row).toBe(7);
    expect(board.positions[7][2].col).toBe(2);
  });
});

describe('Corner Position Detection', () => {
  it('should identify all four corners', () => {
    const board = createBoard();

    expect(isCorner(board, 0, 0)).toBe(true);
    expect(isCorner(board, 0, 9)).toBe(true);
    expect(isCorner(board, 9, 0)).toBe(true);
    expect(isCorner(board, 9, 9)).toBe(true);
  });

  it('should return false for non-corner positions', () => {
    const board = createBoard();

    expect(isCorner(board, 0, 5)).toBe(false);
    expect(isCorner(board, 5, 0)).toBe(false);
    expect(isCorner(board, 5, 5)).toBe(false);
    expect(isCorner(board, 9, 5)).toBe(false);
  });

  it('should mark corners as available to all players', () => {
    const board = createBoard();

    // Corners should have null cardId
    expect(board.positions[0][0].cardId).toBeNull();
    expect(board.positions[0][9].cardId).toBeNull();
    expect(board.positions[9][0].cardId).toBeNull();
    expect(board.positions[9][9].cardId).toBeNull();
  });
});

describe('Get Position', () => {
  it('should retrieve position by row and col', () => {
    const board = createBoard();

    const position = getPosition(board, 5, 5);

    expect(position.row).toBe(5);
    expect(position.col).toBe(5);
    expect(position.cardId).toBeTruthy(); // Should have a card ID
  });

  it('should throw error for invalid row', () => {
    const board = createBoard();

    expect(() => getPosition(board, -1, 5)).toThrow('Invalid position');
    expect(() => getPosition(board, 10, 5)).toThrow('Invalid position');
  });

  it('should throw error for invalid col', () => {
    const board = createBoard();

    expect(() => getPosition(board, 5, -1)).toThrow('Invalid position');
    expect(() => getPosition(board, 5, 10)).toThrow('Invalid position');
  });
});

describe('Chip Placement', () => {
  it('should place chip at position', () => {
    const board = createBoard();

    const updatedBoard = setChip(board, 5, 5, 'blue');

    expect(updatedBoard.positions[5][5].chip).toBe('blue');
  });

  it('should not mutate original board when placing chip', () => {
    const board = createBoard();

    const updatedBoard = setChip(board, 5, 5, 'blue');

    expect(board.positions[5][5].chip).toBeNull();
    expect(updatedBoard.positions[5][5].chip).toBe('blue');
  });

  it('should place chips at different positions', () => {
    let board = createBoard();

    board = setChip(board, 2, 3, 'blue');
    board = setChip(board, 7, 8, 'green');

    expect(board.positions[2][3].chip).toBe('blue');
    expect(board.positions[7][8].chip).toBe('green');
  });

  it('should replace existing chip when placing at occupied position', () => {
    let board = createBoard();

    board = setChip(board, 5, 5, 'blue');
    board = setChip(board, 5, 5, 'green');

    expect(board.positions[5][5].chip).toBe('green');
  });
});

describe('Chip Removal', () => {
  it('should remove chip from position', () => {
    let board = createBoard();
    board = setChip(board, 5, 5, 'blue');

    const updatedBoard = removeChip(board, 5, 5);

    expect(updatedBoard.positions[5][5].chip).toBeNull();
  });

  it('should not mutate original board when removing chip', () => {
    let board = createBoard();
    board = setChip(board, 5, 5, 'blue');

    const updatedBoard = removeChip(board, 5, 5);

    expect(board.positions[5][5].chip).toBe('blue');
    expect(updatedBoard.positions[5][5].chip).toBeNull();
  });

  it('should handle removing chip from empty position', () => {
    const board = createBoard();

    const updatedBoard = removeChip(board, 5, 5);

    expect(updatedBoard.positions[5][5].chip).toBeNull();
  });
});

describe('Board State Immutability', () => {
  it('should maintain immutability through all operations', () => {
    const original = createBoard();

    const withChip = setChip(original, 5, 5, 'blue');
    const withoutChip = removeChip(withChip, 5, 5);

    // Original should remain unchanged
    expect(original.positions[5][5].chip).toBeNull();

    // Each operation should produce new state
    expect(withChip.positions[5][5].chip).toBe('blue');
    expect(withoutChip.positions[5][5].chip).toBeNull();
  });
});
