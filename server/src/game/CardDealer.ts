/**
 * CardDealer Module
 * Server-side card dealing logic to ensure all players get the same deck
 */

// Card types matching frontend
export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const CARDS_PER_PLAYER_2P = 7;

/**
 * Create a single card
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
 * Initialize game with shuffled and dealt cards
 */
export function initializeGameCards(): {
  player1Hand: Card[];
  player2Hand: Card[];
  remainingDeck: Card[];
} {
  const deck = shuffleDeck(createDeck());
  const { hands, remainingDeck } = dealCards(deck, 2, CARDS_PER_PLAYER_2P);

  return {
    player1Hand: hands[0],
    player2Hand: hands[1],
    remainingDeck,
  };
}
