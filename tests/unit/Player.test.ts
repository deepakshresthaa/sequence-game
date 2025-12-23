/**
 * Unit Tests for Player Module
 * Following TDD methodology: Write tests first, then implement
 */

import { describe, it, expect } from 'vitest';
import { createPlayer, addCardToHand, removeCardFromHand, incrementSequences } from '../../src/game/Player';
import type { Player } from '../../src/game/Player';
import { createCard } from '../../src/game/Card';

describe('Player Creation', () => {
  it('should create a player with id and name', () => {
    const player = createPlayer(1, 'Alice');

    expect(player.id).toBe(1);
    expect(player.name).toBe('Alice');
  });

  it('should assign blue color to player 1', () => {
    const player = createPlayer(1, 'Player 1');
    expect(player.color).toBe('blue');
  });

  it('should assign green color to player 2', () => {
    const player = createPlayer(2, 'Player 2');
    expect(player.color).toBe('green');
  });

  it('should initialize with empty hand', () => {
    const player = createPlayer(1, 'Alice');
    expect(player.hand).toEqual([]);
  });

  it('should initialize with 0 sequences completed', () => {
    const player = createPlayer(1, 'Alice');
    expect(player.sequencesCompleted).toBe(0);
  });

  it('should use default name if not provided', () => {
    const player1 = createPlayer(1);
    const player2 = createPlayer(2);

    expect(player1.name).toBe('Player 1');
    expect(player2.name).toBe('Player 2');
  });
});

describe('Hand Management', () => {
  it('should add card to player hand', () => {
    const player = createPlayer(1, 'Alice');
    const card = createCard('hearts', 'A');

    const updatedPlayer = addCardToHand(player, card);

    expect(updatedPlayer.hand).toHaveLength(1);
    expect(updatedPlayer.hand[0]).toEqual(card);
  });

  it('should add multiple cards to hand', () => {
    let player = createPlayer(1, 'Alice');

    player = addCardToHand(player, createCard('hearts', 'A'));
    player = addCardToHand(player, createCard('diamonds', 'K'));
    player = addCardToHand(player, createCard('clubs', '10'));

    expect(player.hand).toHaveLength(3);
  });

  it('should not mutate original player when adding card', () => {
    const player = createPlayer(1, 'Alice');
    const card = createCard('hearts', 'A');

    const updatedPlayer = addCardToHand(player, card);

    expect(player.hand).toHaveLength(0);
    expect(updatedPlayer.hand).toHaveLength(1);
  });

  it('should remove card from hand by card ID', () => {
    let player = createPlayer(1, 'Alice');
    const card1 = createCard('hearts', 'A');
    const card2 = createCard('diamonds', 'K');

    player = addCardToHand(player, card1);
    player = addCardToHand(player, card2);

    const updatedPlayer = removeCardFromHand(player, 'hearts-A');

    expect(updatedPlayer.hand).toHaveLength(1);
    expect(updatedPlayer.hand[0].id).toBe('diamonds-K');
  });

  it('should not mutate original player when removing card', () => {
    let player = createPlayer(1, 'Alice');
    player = addCardToHand(player, createCard('hearts', 'A'));

    const updatedPlayer = removeCardFromHand(player, 'hearts-A');

    expect(player.hand).toHaveLength(1);
    expect(updatedPlayer.hand).toHaveLength(0);
  });

  it('should return same player if card not found in hand', () => {
    let player = createPlayer(1, 'Alice');
    player = addCardToHand(player, createCard('hearts', 'A'));

    const updatedPlayer = removeCardFromHand(player, 'diamonds-K');

    expect(updatedPlayer.hand).toHaveLength(1);
    expect(updatedPlayer.hand[0].id).toBe('hearts-A');
  });
});

describe('Sequence Tracking', () => {
  it('should increment sequences completed', () => {
    const player = createPlayer(1, 'Alice');

    const updated = incrementSequences(player);

    expect(updated.sequencesCompleted).toBe(1);
  });

  it('should increment multiple times', () => {
    let player = createPlayer(1, 'Alice');

    player = incrementSequences(player);
    player = incrementSequences(player);

    expect(player.sequencesCompleted).toBe(2);
  });

  it('should not mutate original player', () => {
    const player = createPlayer(1, 'Alice');

    const updated = incrementSequences(player);

    expect(player.sequencesCompleted).toBe(0);
    expect(updated.sequencesCompleted).toBe(1);
  });
});

describe('Player State Immutability', () => {
  it('should maintain immutability through all operations', () => {
    const original = createPlayer(1, 'Alice');

    const withCard = addCardToHand(original, createCard('hearts', 'A'));
    const withoutCard = removeCardFromHand(withCard, 'hearts-A');
    const withSequence = incrementSequences(withoutCard);

    // Original should remain unchanged
    expect(original.hand).toHaveLength(0);
    expect(original.sequencesCompleted).toBe(0);

    // Each operation should produce new state
    expect(withCard.hand).toHaveLength(1);
    expect(withoutCard.hand).toHaveLength(0);
    expect(withSequence.sequencesCompleted).toBe(1);
  });
});
