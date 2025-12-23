/**
 * Unit Tests for Dead Card Detection
 * A card is "dead" when both of its board positions are occupied
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createBoard, setChip } from '../../src/game/Board';
import { isDeadCard } from '../../src/rules/MoveValidator';
import type { Board } from '../../src/game/Board';

describe('Dead Card Detection', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should detect card as dead when both positions occupied', () => {
    // Find a card that appears twice on the board
    // Looking at BoardLayout, most cards appear twice (except Jacks and corners)
    const cardId = 'hearts-2'; // This card should appear at two positions

    // Find the two positions for this card
    const positions: Array<{ row: number; col: number }> = [];
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        if (board.positions[row][col].cardId === cardId) {
          positions.push({ row, col });
        }
      }
    }

    // Should find exactly 2 positions
    expect(positions.length).toBe(2);

    // Place chips on both positions
    board = setChip(board, positions[0].row, positions[0].col, 'blue');
    board = setChip(board, positions[1].row, positions[1].col, 'green');

    // Card should now be dead
    expect(isDeadCard(board, cardId)).toBe(true);
  });

  it('should not detect card as dead when only one position occupied', () => {
    const cardId = 'hearts-2';

    // Find one position
    let foundRow = -1;
    let foundCol = -1;
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        if (board.positions[row][col].cardId === cardId) {
          foundRow = row;
          foundCol = col;
          break;
        }
      }
      if (foundRow !== -1) break;
    }

    // Place chip on only one position
    board = setChip(board, foundRow, foundCol, 'blue');

    // Card should not be dead yet
    expect(isDeadCard(board, cardId)).toBe(false);
  });

  it('should not detect card as dead when neither position occupied', () => {
    const cardId = 'hearts-2';

    // No chips placed
    expect(isDeadCard(board, cardId)).toBe(false);
  });

  it('should handle Jacks correctly (never dead - they are special)', () => {
    // One-Eyed Jacks (spades-J, clubs-J) - chip removal
    expect(isDeadCard(board, 'spades-J')).toBe(false);
    expect(isDeadCard(board, 'clubs-J')).toBe(false);

    // Two-Eyed Jacks (hearts-J, diamonds-J) - wild cards
    expect(isDeadCard(board, 'hearts-J')).toBe(false);
    expect(isDeadCard(board, 'diamonds-J')).toBe(false);
  });

  it('should detect dead card even when positions occupied by same color', () => {
    const cardId = 'diamonds-3';

    // Find the two positions
    const positions: Array<{ row: number; col: number }> = [];
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        if (board.positions[row][col].cardId === cardId) {
          positions.push({ row, col });
        }
      }
    }

    // Place chips of same color on both
    board = setChip(board, positions[0].row, positions[0].col, 'blue');
    board = setChip(board, positions[1].row, positions[1].col, 'blue');

    // Still dead
    expect(isDeadCard(board, cardId)).toBe(true);
  });

  it('should handle cards that only appear once on board', () => {
    // Corner positions don't have regular cards
    // Some cards might only appear once (if any exist in Sequence)
    // This test ensures the function handles edge cases

    const nonExistentCard = 'hearts-X';
    expect(isDeadCard(board, nonExistentCard)).toBe(false);
  });
});
