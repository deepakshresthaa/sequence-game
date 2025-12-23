/**
 * Unit Tests for GameState Module
 * Following TDD methodology: Write tests first, then implement
 */

import { describe, it, expect } from 'vitest';
import {
  createGameState,
  setSelectedCard,
  clearSelectedCard,
  setWinner,
  type GameState,
} from '../../src/game/GameState';
import { createBoard } from '../../src/game/Board';
import { createPlayer } from '../../src/game/Player';
import { createTurnManager } from '../../src/rules/TurnManager';

describe('GameState - Initialization', () => {
  it('should create initial game state with 2 players', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');
    const board = createBoard();
    const turnManager = createTurnManager(2, 0);

    const gameState = createGameState([player1, player2], board, turnManager, []);

    expect(gameState.players).toHaveLength(2);
    expect(gameState.board).toBeDefined();
    expect(gameState.turnManager).toBeDefined();
    expect(gameState.selectedCardId).toBeNull();
    expect(gameState.winner).toBeNull();
  });

  it('should initialize with empty deck', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');
    const board = createBoard();
    const turnManager = createTurnManager(2, 0);

    const gameState = createGameState([player1, player2], board, turnManager, []);

    expect(gameState.remainingDeck).toEqual([]);
  });

  it('should initialize with provided deck', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');
    const board = createBoard();
    const turnManager = createTurnManager(2, 0);
    const deck = [
      { id: 'hearts-A', suit: 'hearts' as const, rank: 'A' as const },
      { id: 'spades-K', suit: 'spades' as const, rank: 'K' as const },
    ];

    const gameState = createGameState([player1, player2], board, turnManager, deck);

    expect(gameState.remainingDeck).toHaveLength(2);
  });
});

describe('GameState - Card Selection', () => {
  it('should set selected card ID', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');
    const board = createBoard();
    const turnManager = createTurnManager(2, 0);

    let gameState = createGameState([player1, player2], board, turnManager, []);
    gameState = setSelectedCard(gameState, 'hearts-A');

    expect(gameState.selectedCardId).toBe('hearts-A');
  });

  it('should clear selected card', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');
    const board = createBoard();
    const turnManager = createTurnManager(2, 0);

    let gameState = createGameState([player1, player2], board, turnManager, []);
    gameState = setSelectedCard(gameState, 'hearts-A');
    gameState = clearSelectedCard(gameState);

    expect(gameState.selectedCardId).toBeNull();
  });
});

describe('GameState - Winner', () => {
  it('should start with no winner', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');
    const board = createBoard();
    const turnManager = createTurnManager(2, 0);

    const gameState = createGameState([player1, player2], board, turnManager, []);

    expect(gameState.winner).toBeNull();
  });

  it('should set winner', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');
    const board = createBoard();
    const turnManager = createTurnManager(2, 0);

    let gameState = createGameState([player1, player2], board, turnManager, []);
    gameState = setWinner(gameState, 'blue');

    expect(gameState.winner).toBe('blue');
  });
});

describe('GameState - Immutability', () => {
  it('should not mutate original state when setting selected card', () => {
    const player1 = createPlayer(1, 'Player 1');
    const player2 = createPlayer(2, 'Player 2');
    const board = createBoard();
    const turnManager = createTurnManager(2, 0);

    const gameState = createGameState([player1, player2], board, turnManager, []);
    const newGameState = setSelectedCard(gameState, 'hearts-A');

    expect(gameState.selectedCardId).toBeNull();
    expect(newGameState.selectedCardId).toBe('hearts-A');
  });
});
