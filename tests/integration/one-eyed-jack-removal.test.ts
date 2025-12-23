/**
 * Integration Test for One-Eyed Jack Chip Removal
 * Verifies that removing a chip leaves the spot EMPTY, not replaced
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createBoard, setChip, removeChip } from '../../src/game/Board';
import { canPlaceChip } from '../../src/rules/MoveValidator';
import type { Board } from '../../src/game/Board';

describe('One-Eyed Jack Chip Removal', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should allow One-Eyed Jack to target opponent chip', () => {
    // Place a blue chip
    board = setChip(board, 5, 5, 'blue');

    // Green player tries to remove it with One-Eyed Jack
    const canRemove = canPlaceChip(board, 'spades-J', 5, 5, 'green');

    expect(canRemove).toBe(true);
  });

  it('should NOT allow One-Eyed Jack to target own chip', () => {
    // Place a blue chip
    board = setChip(board, 5, 5, 'blue');

    // Blue player tries to remove their own chip - should fail
    const canRemove = canPlaceChip(board, 'spades-J', 5, 5, 'blue');

    expect(canRemove).toBe(false);
  });

  it('should NOT allow One-Eyed Jack on empty position', () => {
    // Try to use One-Eyed Jack on empty spot
    const canRemove = canPlaceChip(board, 'spades-J', 5, 5, 'green');

    expect(canRemove).toBe(false);
  });

  it('CRITICAL: should NOT place a chip when using One-Eyed Jack', () => {
    // This is the bug the user reported!
    // After using One-Eyed Jack to remove a chip, the spot should be EMPTY

    // Setup: Blue has a chip at (5, 5)
    board = setChip(board, 5, 5, 'blue');
    expect(board.positions[5][5].chip).toBe('blue');

    // Green player uses One-Eyed Jack to remove it
    // In the actual game, this would:
    // 1. Validate the move (canPlaceChip returns true)
    // 2. Call removeChip(board, 5, 5)
    // 3. The spot should be EMPTY

    // Simulate the removal
    board = removeChip(board, 5, 5);

    // CRITICAL CHECK: Spot should be EMPTY (null), not green!
    expect(board.positions[5][5].chip).toBeNull();
    expect(board.positions[5][5].chip).not.toBe('green');
    expect(board.positions[5][5].chip).not.toBe('blue');
  });

  it('should verify removal flow: blue chip -> remove -> empty', () => {
    // Place blue chip
    board = setChip(board, 3, 3, 'blue');
    expect(board.positions[3][3].chip).toBe('blue');

    // Remove it
    board = removeChip(board, 3, 3);

    // Verify empty
    expect(board.positions[3][3].chip).toBeNull();
  });

  it('should verify removal flow: green chip -> remove -> empty', () => {
    // Place green chip
    board = setChip(board, 7, 7, 'green');
    expect(board.positions[7][7].chip).toBe('green');

    // Remove it
    board = removeChip(board, 7, 7);

    // Verify empty
    expect(board.positions[7][7].chip).toBeNull();
  });
});
