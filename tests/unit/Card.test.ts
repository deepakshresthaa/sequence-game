/**
 * Unit Tests for Card Module
 * Following TDD methodology: Write tests first, then implement
 */

import { describe, it, expect } from 'vitest';
import { createCard, createDeck, shuffleDeck, dealCards, isTwoEyedJack, isOneEyedJack } from '../../src/game/Card';
import type { Card } from '../../src/game/Card';

describe('Card Creation', () => {
  it('should create a card with suit and rank', () => {
    const card = createCard('hearts', 'A');

    expect(card.suit).toBe('hearts');
    expect(card.rank).toBe('A');
    expect(card.id).toBe('hearts-A');
  });

  it('should create cards with different suits', () => {
    const heartCard = createCard('hearts', 'K');
    const diamondCard = createCard('diamonds', 'Q');
    const clubCard = createCard('clubs', '10');
    const spadeCard = createCard('spades', '2');

    expect(heartCard.suit).toBe('hearts');
    expect(diamondCard.suit).toBe('diamonds');
    expect(clubCard.suit).toBe('clubs');
    expect(spadeCard.suit).toBe('spades');
  });

  it('should create cards with different ranks', () => {
    const ace = createCard('hearts', 'A');
    const two = createCard('hearts', '2');
    const jack = createCard('hearts', 'J');
    const queen = createCard('hearts', 'Q');
    const king = createCard('hearts', 'K');

    expect(ace.rank).toBe('A');
    expect(two.rank).toBe('2');
    expect(jack.rank).toBe('J');
    expect(queen.rank).toBe('Q');
    expect(king.rank).toBe('K');
  });

  it('should generate unique IDs in format suit-rank', () => {
    const card1 = createCard('hearts', 'A');
    const card2 = createCard('clubs', '10');
    const card3 = createCard('spades', 'J');

    expect(card1.id).toBe('hearts-A');
    expect(card2.id).toBe('clubs-10');
    expect(card3.id).toBe('spades-J');
  });
});

describe('Deck Creation', () => {
  it('should create a deck with 52 cards', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
  });

  it('should have 13 cards of each suit', () => {
    const deck = createDeck();

    const hearts = deck.filter(card => card.suit === 'hearts');
    const diamonds = deck.filter(card => card.suit === 'diamonds');
    const clubs = deck.filter(card => card.suit === 'clubs');
    const spades = deck.filter(card => card.suit === 'spades');

    expect(hearts).toHaveLength(13);
    expect(diamonds).toHaveLength(13);
    expect(clubs).toHaveLength(13);
    expect(spades).toHaveLength(13);
  });

  it('should have 4 cards of each rank', () => {
    const deck = createDeck();

    const aces = deck.filter(card => card.rank === 'A');
    const kings = deck.filter(card => card.rank === 'K');
    const twos = deck.filter(card => card.rank === '2');

    expect(aces).toHaveLength(4);
    expect(kings).toHaveLength(4);
    expect(twos).toHaveLength(4);
  });

  it('should create unique cards (no duplicates)', () => {
    const deck = createDeck();
    const ids = deck.map(card => card.id);
    const uniqueIds = new Set(ids);

    expect(uniqueIds.size).toBe(52);
  });
});

describe('Deck Shuffling', () => {
  it('should return array with same length', () => {
    const deck = createDeck();
    const shuffled = shuffleDeck(deck);

    expect(shuffled).toHaveLength(52);
  });

  it('should contain all the same cards', () => {
    const deck = createDeck();
    const shuffled = shuffleDeck(deck);

    const originalIds = deck.map(c => c.id).sort();
    const shuffledIds = shuffled.map(c => c.id).sort();

    expect(shuffledIds).toEqual(originalIds);
  });

  it('should likely change card order (probabilistic)', () => {
    const deck = createDeck();
    const shuffled = shuffleDeck(deck);

    // Check if at least some cards changed position
    let differentPositions = 0;
    for (let i = 0; i < deck.length; i++) {
      if (deck[i].id !== shuffled[i].id) {
        differentPositions++;
      }
    }

    // Extremely unlikely to have 0 changes in a proper shuffle
    expect(differentPositions).toBeGreaterThan(0);
  });
});

describe('Dealing Cards', () => {
  it('should deal correct number of cards per player', () => {
    const deck = createDeck();
    const result = dealCards(deck, 2, 7);

    expect(result.hands).toHaveLength(2);
    expect(result.hands[0]).toHaveLength(7);
    expect(result.hands[1]).toHaveLength(7);
  });

  it('should reduce deck by dealt cards', () => {
    const deck = createDeck();
    const result = dealCards(deck, 2, 7);

    // 52 - (2 players * 7 cards) = 38 remaining
    expect(result.remainingDeck).toHaveLength(38);
  });

  it('should not modify original deck', () => {
    const deck = createDeck();
    const originalLength = deck.length;

    dealCards(deck, 2, 7);

    expect(deck).toHaveLength(originalLength);
  });

  it('should deal unique cards to each player', () => {
    const deck = createDeck();
    const result = dealCards(deck, 2, 7);

    const hand1Ids = result.hands[0].map(c => c.id);
    const hand2Ids = result.hands[1].map(c => c.id);

    // No card should appear in both hands
    const intersection = hand1Ids.filter(id => hand2Ids.includes(id));
    expect(intersection).toHaveLength(0);
  });
});

describe('Special Jack Detection', () => {
  it('should identify Two-Eyed Jacks (wild cards)', () => {
    const heartsJack = createCard('hearts', 'J');
    const diamondsJack = createCard('diamonds', 'J');

    expect(isTwoEyedJack(heartsJack)).toBe(true);
    expect(isTwoEyedJack(diamondsJack)).toBe(true);
  });

  it('should identify One-Eyed Jacks (removal cards)', () => {
    const spadesJack = createCard('spades', 'J');
    const clubsJack = createCard('clubs', 'J');

    expect(isOneEyedJack(spadesJack)).toBe(true);
    expect(isOneEyedJack(clubsJack)).toBe(true);
  });

  it('should not identify non-Jacks as special', () => {
    const ace = createCard('hearts', 'A');
    const king = createCard('diamonds', 'K');

    expect(isTwoEyedJack(ace)).toBe(false);
    expect(isOneEyedJack(king)).toBe(false);
  });

  it('should distinguish between Two-Eyed and One-Eyed Jacks', () => {
    const heartsJack = createCard('hearts', 'J');
    const spadesJack = createCard('spades', 'J');

    expect(isTwoEyedJack(heartsJack)).toBe(true);
    expect(isOneEyedJack(heartsJack)).toBe(false);

    expect(isOneEyedJack(spadesJack)).toBe(true);
    expect(isTwoEyedJack(spadesJack)).toBe(false);
  });
});
