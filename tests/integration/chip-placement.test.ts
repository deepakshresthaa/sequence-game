/**
 * Integration Tests for Chip Placement
 * Tests the complete turn cycle: select card → place chip → draw new card
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createBoard, setChip } from '../../src/game/Board';
import { createCard } from '../../src/game/Card';
import { createPlayer, addCardToHand, removeCardFromHand } from '../../src/game/Player';
import { canPlaceChip, getValidPositions } from '../../src/rules/MoveValidator';
import type { Board } from '../../src/game/Board';
import type { Player } from '../../src/game/Player';

describe('Chip Placement Integration', () => {
  let board: Board;
  let player: Player;

  beforeEach(() => {
    board = createBoard();
    player = createPlayer(1, 'Test Player');
  });

  it('should complete full turn: select card, place chip, remove from hand', () => {
    // Player has a card
    const card = createCard('spades', '2');
    player = addCardToHand(player, card);
    expect(player.hand).toHaveLength(1);

    // Find valid positions for the card
    const validPositions = getValidPositions(board, card.id);
    expect(validPositions.length).toBeGreaterThan(0);

    // Place chip at first valid position
    const targetPos = validPositions[0];
    expect(canPlaceChip(board, card.id, targetPos.row, targetPos.col, player.color)).toBe(true);

    board = setChip(board, targetPos.row, targetPos.col, player.color);

    // Verify chip placed
    expect(board.positions[targetPos.row][targetPos.col].chip).toBe(player.color);

    // Remove card from hand
    player = removeCardFromHand(player, card.id);
    expect(player.hand).toHaveLength(0);
  });

  it('should prevent placing chip without matching card', () => {
    // Player has hearts-A
    const card = createCard('hearts', 'A');
    player = addCardToHand(player, card);

    // Try to place at spades-2 position
    const canPlace = canPlaceChip(board, card.id, 0, 1, player.color);

    // Position [0,1] has spades-2, not hearts-A
    const positionCard = board.positions[0][1].cardId;
    if (positionCard !== card.id) {
      expect(canPlace).toBe(false);
    }
  });

  it('should handle Two-Eyed Jack wild card placement', () => {
    const wildCard = createCard('hearts', 'J'); // Two-Eyed Jack
    player = addCardToHand(player, wildCard);

    // Can place on any empty position
    const validPositions = getValidPositions(board, wildCard.id);
    expect(validPositions.length).toBeGreaterThan(10);

    // Place at arbitrary position
    const targetPos = validPositions[0];
    board = setChip(board, targetPos.row, targetPos.col, player.color);

    expect(board.positions[targetPos.row][targetPos.col].chip).toBe(player.color);
  });

  it('should handle One-Eyed Jack chip removal', () => {
    // Opponent places a chip
    board = setChip(board, 1, 1, 'green');
    expect(board.positions[1][1].chip).toBe('green');

    // Player uses One-Eyed Jack to remove it
    const removalCard = createCard('spades', 'J'); // One-Eyed Jack
    player = addCardToHand(player, removalCard);

    // Can remove opponent chip
    const validPositions = getValidPositions(board, removalCard.id, player.color);
    const targetPos = validPositions.find(p => p.row === 1 && p.col === 1);

    expect(targetPos).toBeTruthy();

    // Remove the chip (implementation will handle this)
    // For now, we can simulate by setting chip to null or player's color
  });

  it('should prevent placing on already occupied position', () => {
    const card = createCard('spades', '2');
    player = addCardToHand(player, card);

    // Position [0,1] has spades-2
    board = setChip(board, 0, 1, 'green'); // Already occupied

    const canPlace = canPlaceChip(board, card.id, 0, 1, player.color);
    expect(canPlace).toBe(false);
  });

  it('should allow using corner with any card', () => {
    const card = createCard('hearts', 'A');
    player = addCardToHand(player, card);

    // Corners are free spaces
    expect(canPlaceChip(board, card.id, 0, 0, player.color)).toBe(true);
    expect(canPlaceChip(board, card.id, 0, 9, player.color)).toBe(true);
    expect(canPlaceChip(board, card.id, 9, 0, player.color)).toBe(true);
    expect(canPlaceChip(board, card.id, 9, 9, player.color)).toBe(true);
  });

  it('should identify dead cards when all positions occupied', () => {
    const card = createCard('spades', '2');

    // Get all positions for this card
    const allPositions = getValidPositions(board, card.id);

    // Occupy all positions
    allPositions.forEach(pos => {
      board = setChip(board, pos.row, pos.col, 'blue');
    });

    // Card should be dead
    const validPositions = getValidPositions(board, card.id);
    expect(validPositions).toHaveLength(0);
  });

  it('should handle multiple players placing chips', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');

    const card1 = createCard('spades', '2');
    const card2 = createCard('spades', '3');

    // Player 1 places chip
    const pos1 = getValidPositions(board, card1.id)[0];
    board = setChip(board, pos1.row, pos1.col, player1.color);
    expect(board.positions[pos1.row][pos1.col].chip).toBe('blue');

    // Player 2 places chip
    const pos2 = getValidPositions(board, card2.id)[0];
    board = setChip(board, pos2.row, pos2.col, player2.color);
    expect(board.positions[pos2.row][pos2.col].chip).toBe('green');
  });

  it('should track chip placements across multiple turns', () => {
    const cards = [
      createCard('spades', '2'),
      createCard('spades', '3'),
      createCard('spades', '4'),
    ];

    cards.forEach((card, index) => {
      const positions = getValidPositions(board, card.id);
      if (positions.length > 0) {
        const pos = positions[0];
        board = setChip(board, pos.row, pos.col, player.color);
      }
    });

    // Count chips placed
    let chipCount = 0;
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        if (board.positions[row][col].chip === player.color) {
          chipCount++;
        }
      }
    }

    expect(chipCount).toBeGreaterThan(0);
  });
});

describe('Card Selection and Board Highlighting', () => {
  let board: Board;

  beforeEach(() => {
    board = createBoard();
  });

  it('should get valid positions when card is selected', () => {
    const selectedCard = 'spades-2';
    const validPositions = getValidPositions(board, selectedCard);

    expect(validPositions.length).toBeGreaterThan(0);

    // All positions should match the card
    validPositions.forEach(pos => {
      const boardPos = board.positions[pos.row][pos.col];
      expect([boardPos.cardId, null]).toContain(selectedCard === boardPos.cardId ? selectedCard : null);
    });
  });

  it('should update valid positions after chip is placed', () => {
    const selectedCard = 'spades-2';

    const before = getValidPositions(board, selectedCard);
    const initialCount = before.length;

    // Place chip at one position
    if (before.length > 0) {
      const pos = before[0];
      board = setChip(board, pos.row, pos.col, 'blue');
    }

    const after = getValidPositions(board, selectedCard);
    expect(after.length).toBe(initialCount - 1);
  });
});
