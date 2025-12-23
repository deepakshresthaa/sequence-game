/**
 * Card Module
 * Handles card creation, deck management, and card operations
 */

import { SUITS, RANKS, TWO_EYED_JACKS, ONE_EYED_JACKS, type Suit, type Rank } from '../utils/Constants';

/**
 * Card interface representing a playing card
 */
export interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

/**
 * Create a single card
 * @param suit Card suit (hearts, diamonds, clubs, spades)
 * @param rank Card rank (A, 2-10, J, Q, K)
 * @returns Card object
 */
export function createCard(suit: Suit, rank: Rank): Card {
  return {
    suit,
    rank,
    id: `${suit}-${rank}`,
  };
}

/**
 * Create a standard 52-card deck
 * @returns Array of 52 cards
 */
export function createDeck(): Card[] {
  const deck: Card[] = [];

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push(createCard(suit, rank));
    }
  }

  return deck;
}

/**
 * Shuffle a deck using Fisher-Yates algorithm
 * @param deck Array of cards to shuffle
 * @returns New shuffled array (does not modify original)
 */
export function shuffleDeck(deck: Card[]): Card[] {
  // Create a copy to avoid mutating original
  const shuffled = [...deck];

  // Fisher-Yates shuffle
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

/**
 * Deal cards to players
 * @param deck Deck to deal from
 * @param playerCount Number of players
 * @param cardsPerPlayer Number of cards each player receives
 * @returns Object with player hands and remaining deck
 */
export function dealCards(
  deck: Card[],
  playerCount: number,
  cardsPerPlayer: number
): {
  hands: Card[][];
  remainingDeck: Card[];
} {
  // Create a copy to avoid mutating original
  const deckCopy = [...deck];
  const hands: Card[][] = [];

  // Deal cards to each player
  for (let player = 0; player < playerCount; player++) {
    const hand: Card[] = [];
    for (let card = 0; card < cardsPerPlayer; card++) {
      const dealtCard = deckCopy.shift();
      if (dealtCard) {
        hand.push(dealtCard);
      }
    }
    hands.push(hand);
  }

  return {
    hands,
    remainingDeck: deckCopy,
  };
}

/**
 * Check if a card is a Two-Eyed Jack (wild card)
 * Two-Eyed Jacks: Hearts-J and Diamonds-J
 * @param card Card object or card ID string
 * @returns true if card is a Two-Eyed Jack
 */
export function isTwoEyedJack(card: Card | string): boolean {
  const cardId = typeof card === 'string' ? card : card.id;
  return TWO_EYED_JACKS.includes(cardId as typeof TWO_EYED_JACKS[number]);
}

/**
 * Check if a card is a One-Eyed Jack (removal card)
 * One-Eyed Jacks: Spades-J and Clubs-J
 * @param card Card object or card ID string
 * @returns true if card is a One-Eyed Jack
 */
export function isOneEyedJack(card: Card | string): boolean {
  const cardId = typeof card === 'string' ? card : card.id;
  return ONE_EYED_JACKS.includes(cardId as typeof ONE_EYED_JACKS[number]);
}

/**
 * Draw a single card from the deck
 * @param deck Deck to draw from
 * @returns Object with drawn card and remaining deck
 */
export function drawCard(deck: Card[]): {
  card: Card | null;
  remainingDeck: Card[];
} {
  const deckCopy = [...deck];
  const card = deckCopy.shift() || null;

  return {
    card,
    remainingDeck: deckCopy,
  };
}
