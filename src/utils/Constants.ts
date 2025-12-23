/**
 * Game Constants
 * Core configuration values for Sequence board game
 */

// Board dimensions
export const GRID_ROWS = 10;
export const GRID_COLS = 10;
export const TOTAL_POSITIONS = GRID_ROWS * GRID_COLS;

// Corner positions (free spaces for all players)
export const CORNER_POSITIONS = [
  { row: 0, col: 0 },
  { row: 0, col: 9 },
  { row: 9, col: 0 },
  { row: 9, col: 9 },
] as const;

// Card deck
export const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export const CARDS_IN_DECK = 52;

// Special Jacks
export const TWO_EYED_JACKS = ['hearts-J', 'diamonds-J'] as const;
export const ONE_EYED_JACKS = ['spades-J', 'clubs-J'] as const;

// Game configuration
export const CARDS_PER_PLAYER_2P = 7; // Cards per player in 2-player game
export const SEQUENCE_LENGTH = 5; // Number of chips in a row to form a sequence
export const SEQUENCES_TO_WIN = 2; // Number of sequences needed to win

// Player configuration
export const PLAYER_COLORS = ['blue', 'green'] as const;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 2; // Hot-seat mode supports 2 players

// UI/Performance
export const MAX_INTERACTION_TIME_MS = 100; // Maximum time for interaction response
export const MAX_SEQUENCE_DETECTION_TIME_MS = 200; // Maximum time for sequence detection
export const TARGET_FPS = 60;

// Touch targets (accessibility)
export const MIN_TOUCH_TARGET_SIZE = 44; // pixels (44x44 minimum for touch)

// Type exports
export type Suit = typeof SUITS[number];
export type Rank = typeof RANKS[number];
export type ChipColor = typeof PLAYER_COLORS[number];
