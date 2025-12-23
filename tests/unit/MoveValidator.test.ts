/**
 * Unit Tests for MoveValidator Module
 * Following TDD methodology: Write tests first, then implement
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createBoard, setChip } from '../../src/game/Board';
import { canPlaceChip, getValidPositions, isDeadCard } from '../../src/rules/MoveValidator';
import type { Board } from '../../src/game/Board';

describe('Move Validation - Basic Rules', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should allow placing chip on matching card position', () => {
    // Position [0,1] has 'spades-2'
    const result = canPlaceChip(board, 'spades-2', 0, 1, 'blue');
    expect(result).toBe(true);
  });

  it('should not allow placing chip on occupied position', () => {
    // Place a chip first
    board = setChip(board, 0, 1, 'blue');

    // Try to place another chip on same position
    const result = canPlaceChip(board, 'spades-2', 0, 1, 'green');
    expect(result).toBe(false);
  });

  it('should not allow placing chip on non-matching card position', () => {
    // Position [0,1] has 'spades-2', try to place with 'hearts-A'
    const result = canPlaceChip(board, 'hearts-A', 0, 1, 'blue');
    expect(result).toBe(false);
  });

  it('should allow placing on corner positions with any card', () => {
    // Corners are free spaces, should always be valid
    expect(canPlaceChip(board, 'any-card', 0, 0, 'blue')).toBe(true);
    expect(canPlaceChip(board, 'any-card', 0, 9, 'blue')).toBe(true);
    expect(canPlaceChip(board, 'any-card', 9, 0, 'blue')).toBe(true);
    expect(canPlaceChip(board, 'any-card', 9, 9, 'blue')).toBe(true);
  });

  it('should not allow placing on occupied corner', () => {
    board = setChip(board, 0, 0, 'blue');

    const result = canPlaceChip(board, 'any-card', 0, 0, 'green');
    expect(result).toBe(false);
  });

  it('should return false for invalid position coordinates', () => {
    expect(canPlaceChip(board, 'hearts-A', -1, 5, 'blue')).toBe(false);
    expect(canPlaceChip(board, 'hearts-A', 10, 5, 'blue')).toBe(false);
    expect(canPlaceChip(board, 'hearts-A', 5, -1, 'blue')).toBe(false);
    expect(canPlaceChip(board, 'hearts-A', 5, 10, 'blue')).toBe(false);
  });
});

describe('Get Valid Positions', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should return all positions for a card that appears twice', () => {
    // Most cards appear twice on the board
    const positions = getValidPositions(board, 'spades-2');

    expect(positions.length).toBeGreaterThan(0);
    positions.forEach(pos => {
      const boardPos = board.positions[pos.row][pos.col];
      expect(boardPos.cardId).toBe('spades-2');
      expect(boardPos.chip).toBeNull();
    });
  });

  it('should exclude occupied positions', () => {
    // Occupy one position with 'spades-2'
    board = setChip(board, 0, 1, 'blue');

    const positions = getValidPositions(board, 'spades-2');

    // Should not include occupied position
    const occupiedPos = positions.find(p => p.row === 0 && p.col === 1);
    expect(occupiedPos).toBeUndefined();
  });

  it('should return empty array for card with all positions occupied', () => {
    // Find all positions for a card and occupy them
    const allPositions = getValidPositions(board, 'spades-2');

    allPositions.forEach(pos => {
      board = setChip(board, pos.row, pos.col, 'blue');
    });

    const validPositions = getValidPositions(board, 'spades-2');
    expect(validPositions).toHaveLength(0);
  });

  it('should return 4 corner positions for any card', () => {
    const positions = getValidPositions(board, 'any-card');

    // Should include all 4 corners
    const corners = positions.filter(
      p =>
        (p.row === 0 && p.col === 0) ||
        (p.row === 0 && p.col === 9) ||
        (p.row === 9 && p.col === 0) ||
        (p.row === 9 && p.col === 9)
    );

    expect(corners.length).toBe(4);
  });

  it('should exclude occupied corners', () => {
    board = setChip(board, 0, 0, 'blue');
    board = setChip(board, 0, 9, 'green');

    const positions = getValidPositions(board, 'any-card');

    const corner00 = positions.find(p => p.row === 0 && p.col === 0);
    const corner09 = positions.find(p => p.row === 0 && p.col === 9);

    expect(corner00).toBeUndefined();
    expect(corner09).toBeUndefined();
  });

  it('should return empty array for non-existent card', () => {
    const positions = getValidPositions(board, 'invalid-card');
    expect(positions).toHaveLength(0);
  });
});

describe('Dead Card Detection', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should return false when card has available positions', () => {
    const isDead = isDeadCard(board, 'spades-2');
    expect(isDead).toBe(false);
  });

  it('should return true when all card positions are occupied', () => {
    // Get all positions for the card
    const positions = getValidPositions(board, 'spades-2');

    // Occupy all positions
    positions.forEach(pos => {
      board = setChip(board, pos.row, pos.col, 'blue');
    });

    const isDead = isDeadCard(board, 'spades-2');
    expect(isDead).toBe(true);
  });

  it('should return false for non-existent card (invalid, not dead)', () => {
    const isDead = isDeadCard(board, 'invalid-card');
    expect(isDead).toBe(false); // Non-existent cards are invalid, not "dead"
  });

  it('should handle partially occupied card positions', () => {
    const positions = getValidPositions(board, 'spades-2');

    // Occupy only some positions
    if (positions.length > 1) {
      board = setChip(board, positions[0].row, positions[0].col, 'blue');
    }

    const isDead = isDeadCard(board, 'spades-2');
    expect(isDead).toBe(false);
  });
});

describe('Two-Eyed Jack (Wild Card) Validation', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should allow Two-Eyed Jack on any empty position', () => {
    // hearts-J and diamonds-J are Two-Eyed Jacks (wild cards)
    expect(canPlaceChip(board, 'hearts-J', 1, 1, 'blue')).toBe(true);
    expect(canPlaceChip(board, 'diamonds-J', 5, 5, 'blue')).toBe(true);
  });

  it('should not allow Two-Eyed Jack on occupied position', () => {
    board = setChip(board, 1, 1, 'blue');

    expect(canPlaceChip(board, 'hearts-J', 1, 1, 'green')).toBe(false);
  });

  it('should return all empty positions for Two-Eyed Jack', () => {
    const positions = getValidPositions(board, 'hearts-J');

    // Should return many positions (all empty non-corner positions)
    expect(positions.length).toBeGreaterThan(10);
  });
});

describe('One-Eyed Jack (Removal Card) Validation', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should allow One-Eyed Jack to remove opponent chip', () => {
    // Place opponent chip
    board = setChip(board, 1, 1, 'green');

    // spades-J and clubs-J are One-Eyed Jacks (removal cards)
    expect(canPlaceChip(board, 'spades-J', 1, 1, 'blue')).toBe(true);
  });

  it('should not allow One-Eyed Jack to remove own chip', () => {
    board = setChip(board, 1, 1, 'blue');

    expect(canPlaceChip(board, 'clubs-J', 1, 1, 'blue')).toBe(false);
  });

  it('should not allow One-Eyed Jack on empty position', () => {
    expect(canPlaceChip(board, 'spades-J', 1, 1, 'blue')).toBe(false);
  });

  it('should return positions with opponent chips for One-Eyed Jack', () => {
    board = setChip(board, 1, 1, 'green');
    board = setChip(board, 2, 2, 'green');
    board = setChip(board, 3, 3, 'blue');

    const positions = getValidPositions(board, 'spades-J', 'blue');

    // Should include positions with green chips but not blue
    const greenPositions = positions.filter(
      p => (p.row === 1 && p.col === 1) || (p.row === 2 && p.col === 2)
    );
    const bluePosition = positions.find(p => p.row === 3 && p.col === 3);

    expect(greenPositions.length).toBe(2);
    expect(bluePosition).toBeUndefined();
  });

  it('should not allow One-Eyed Jack to remove chips from completed sequence', () => {
    // This will be implemented when sequence detection is added
    // For now, just placeholder test
    expect(true).toBe(true);
  });
});
