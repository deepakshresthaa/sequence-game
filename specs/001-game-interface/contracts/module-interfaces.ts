/**
 * Module Interface Contracts
 * Sequence Board Game - Interactive Game Interface
 *
 * These TypeScript interfaces define the contracts between modules.
 * For hot-seat mode (client-side only), there are no HTTP/REST APIs.
 * Instead, these interfaces ensure type safety and clear module boundaries.
 */

// ============================================================================
// Core Data Types
// ============================================================================

export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
export type ChipColor = 'blue' | 'green';
export type TurnPhase = 'selectCard' | 'placeChip' | 'gameOver';
export type SequenceDirection = 'horizontal' | 'vertical' | 'diagonal';

// ============================================================================
// Entity Interfaces
// ============================================================================

export interface ICard {
  suit: Suit;
  rank: Rank;
  id: string; // Format: `${suit}-${rank}`
}

export interface IBoardPosition {
  row: number; // 0-9
  col: number; // 0-9
  cardId: string | null; // null for corners
  chip: IChip | null;
  isCorner: boolean;
  isPartOfSequence: boolean;
}

export interface IChip {
  color: ChipColor;
  playerId: number; // 1 or 2
  position: { row: number; col: number };
  isLocked: boolean; // true if part of completed sequence
}

export interface IPlayer {
  id: number; // 1 or 2
  name: string;
  color: ChipColor;
  hand: ICard[];
  sequencesCompleted: number; // 0-2
}

export interface ISequence {
  positions: IBoardPosition[];
  playerId: number;
  direction: SequenceDirection;
  startPosition: { row: number; col: number };
  endPosition: { row: number; col: number };
}

export interface IGameState {
  board: IBoardPosition[][];
  players: [IPlayer, IPlayer];
  deck: ICard[];
  discardPile: ICard[];
  currentTurn: number; // 1 or 2
  turnPhase: TurnPhase;
  selectedCard: ICard | null;
  sequences: ISequence[];
  winner: number | null; // null if ongoing
}

// ============================================================================
// Game Logic Service Interfaces
// ============================================================================

/**
 * Board Service
 * Manages game board state and operations
 */
export interface IBoardService {
  /**
   * Initialize a new game board with official Sequence card layout
   */
  createBoard(): IBoardPosition[][];

  /**
   * Get board position at row, col
   */
  getPosition(board: IBoardPosition[][], row: number, col: number): IBoardPosition | null;

  /**
   * Find all positions on board that match a card ID
   * @returns Array of positions (usually 2 for most cards, 0 for Jacks)
   */
  findCardPositions(board: IBoardPosition[][], cardId: string): IBoardPosition[];

  /**
   * Place a chip on the board at specified position
   * @returns Updated board or error
   */
  placeChip(
    board: IBoardPosition[][],
    row: number,
    col: number,
    chip: IChip
  ): { success: boolean; board: IBoardPosition[][]; error?: string };

  /**
   * Remove a chip from the board (for One-Eyed Jack)
   * @returns Updated board or error
   */
  removeChip(
    board: IBoardPosition[][],
    row: number,
    col: number
  ): { success: boolean; board: IBoardPosition[][]; error?: string };
}

/**
 * Card Service
 * Manages deck, dealing, and card operations
 */
export interface ICardService {
  /**
   * Create a standard 52-card deck (no Jokers)
   */
  createDeck(): ICard[];

  /**
   * Shuffle deck randomly
   */
  shuffleDeck(deck: ICard[]): ICard[];

  /**
   * Deal cards to players
   * @param count Number of cards per player (7 for 2-player)
   */
  dealCards(deck: ICard[], playerCount: number, cardsPerPlayer: number): {
    hands: ICard[][];
    remainingDeck: ICard[];
  };

  /**
   * Draw one card from deck
   */
  drawCard(deck: ICard[]): { card: ICard | null; remainingDeck: ICard[] };

  /**
   * Check if card is a Two-Eyed Jack (wild)
   */
  isTwoEyedJack(card: ICard): boolean;

  /**
   * Check if card is a One-Eyed Jack (removal)
   */
  isOneEyedJack(card: ICard): boolean;
}

/**
 * Sequence Detector Service
 * Detects completed sequences on the board
 */
export interface ISequenceDetector {
  /**
   * Detect all sequences formed by a newly placed chip
   * @returns Array of detected sequences (can be multiple if crossing sequences)
   */
  detectSequences(
    board: IBoardPosition[][],
    chipPosition: { row: number; col: number },
    color: ChipColor
  ): ISequence[];

  /**
   * Check if a specific sequence of positions forms a valid sequence
   */
  isValidSequence(positions: IBoardPosition[], color: ChipColor): boolean;
}

/**
 * Move Validator Service
 * Validates whether moves are legal according to Sequence rules
 */
export interface IMoveValidator {
  /**
   * Validate card selection
   */
  canSelectCard(card: ICard, player: IPlayer, gameState: IGameState): {
    valid: boolean;
    reason?: string;
  };

  /**
   * Validate chip placement
   */
  canPlaceChip(
    position: IBoardPosition,
    selectedCard: ICard,
    player: IPlayer,
    board: IBoardPosition[][]
  ): {
    valid: boolean;
    reason?: string;
  };

  /**
   * Get valid positions for a selected card
   */
  getValidPositions(
    card: ICard,
    board: IBoardPosition[][],
    player: IPlayer
  ): IBoardPosition[];

  /**
   * Check if card is "dead" (both positions occupied)
   */
  isDeadCard(card: ICard, board: IBoardPosition[][]): boolean;
}

/**
 * Turn Manager Service
 * Manages turn state and transitions
 */
export interface ITurnManager {
  /**
   * Initialize turn for player 1
   */
  initializeTurn(): { currentPlayer: number; phase: TurnPhase };

  /**
   * Advance to next phase (selectCard -> placeChip)
   */
  advancePhase(currentPhase: TurnPhase): TurnPhase;

  /**
   * Switch to other player's turn
   */
  switchTurn(currentPlayer: number): number;

  /**
   * Check if game is over (player has 2 sequences)
   */
  checkWinCondition(players: [IPlayer, IPlayer], sequences: ISequence[]): {
    gameOver: boolean;
    winner: number | null;
  };
}

/**
 * Game State Manager
 * Central state management for the game
 */
export interface IGameStateManager {
  /**
   * Initialize a new game
   */
  initializeGame(player1Name?: string, player2Name?: string): IGameState;

  /**
   * Execute card selection
   */
  selectCard(gameState: IGameState, cardId: string): {
    success: boolean;
    newState: IGameState;
    error?: string;
  };

  /**
   * Execute chip placement
   */
  placeChip(gameState: IGameState, row: number, col: number): {
    success: boolean;
    newState: IGameState;
    error?: string;
    sequencesFormed?: ISequence[];
    gameOver?: boolean;
  };

  /**
   * Discard dead card and draw new one
   */
  discardDeadCard(gameState: IGameState, cardId: string): {
    success: boolean;
    newState: IGameState;
    error?: string;
  };

  /**
   * Reset game to initial state
   */
  resetGame(): IGameState;
}

// ============================================================================
// UI Renderer Interfaces
// ============================================================================

/**
 * Board Renderer
 * Handles DOM manipulation for game board
 */
export interface IBoardRenderer {
  /**
   * Render the game board to DOM
   */
  render(board: IBoardPosition[][], containerElement: HTMLElement): void;

  /**
   * Highlight valid positions for card placement
   */
  highlightPositions(positions: IBoardPosition[]): void;

  /**
   * Clear all highlights
   */
  clearHighlights(): void;

  /**
   * Update single position (for chip placement)
   */
  updatePosition(position: IBoardPosition): void;

  /**
   * Highlight completed sequence
   */
  highlightSequence(sequence: ISequence): void;
}

/**
 * Card Hand Renderer
 * Handles DOM manipulation for player hand
 */
export interface ICardHandRenderer {
  /**
   * Render player's hand of cards
   */
  render(hand: ICard[], containerElement: HTMLElement, playerId: number): void;

  /**
   * Highlight selected card
   */
  highlightCard(cardId: string): void;

  /**
   * Clear card selection
   */
  clearSelection(): void;

  /**
   * Update hand (when card played or drawn)
   */
  updateHand(hand: ICard[]): void;
}

/**
 * Game UI Controller
 * Coordinates user interactions and game logic
 */
export interface IUIController {
  /**
   * Initialize UI and attach event listeners
   */
  initialize(rootElement: HTMLElement): void;

  /**
   * Handle card click from hand
   */
  onCardClick(cardId: string): void;

  /**
   * Handle board position click
   */
  onBoardClick(row: number, col: number): void;

  /**
   * Handle new game button
   */
  onNewGame(): void;

  /**
   * Update turn indicator display
   */
  updateTurnDisplay(currentPlayer: number, phase: TurnPhase): void;

  /**
   * Display winner message
   */
  showWinnerMessage(playerId: number): void;

  /**
   * Display error message
   */
  showError(message: string): void;
}

// ============================================================================
// Event System
// ============================================================================

export type GameEventType =
  | 'cardSelected'
  | 'chipPlaced'
  | 'sequenceFormed'
  | 'turnChanged'
  | 'gameOver'
  | 'error';

export interface IGameEvent {
  type: GameEventType;
  payload: unknown;
  timestamp: number;
}

export interface IEventBus {
  /**
   * Subscribe to game events
   */
  on(eventType: GameEventType, callback: (event: IGameEvent) => void): void;

  /**
   * Unsubscribe from events
   */
  off(eventType: GameEventType, callback: (event: IGameEvent) => void): void;

  /**
   * Emit event to all subscribers
   */
  emit(event: IGameEvent): void;
}

// ============================================================================
// Utility Interfaces
// ============================================================================

/**
 * Board Layout Configuration
 * Defines the official Sequence board card positions
 */
export interface IBoardLayout {
  /**
   * Get card ID for board position
   * @returns Card ID or null for corners
   */
  getCardAtPosition(row: number, col: number): string | null;

  /**
   * Get all positions where a card appears
   */
  getPositionsForCard(cardId: string): Array<{ row: number; col: number }>;
}

/**
 * Storage Service (Optional Feature)
 * Persists game state to browser storage
 */
export interface IStorageService {
  /**
   * Save game state to localStorage
   */
  saveGame(gameState: IGameState): { success: boolean; error?: string };

  /**
   * Load game state from localStorage
   */
  loadGame(): { success: boolean; gameState?: IGameState; error?: string };

  /**
   * Clear saved game
   */
  clearSave(): void;

  /**
   * Check if saved game exists
   */
  hasSavedGame(): boolean;
}

// ============================================================================
// Configuration
// ============================================================================

export interface IGameConfig {
  /** Number of cards per player in 2-player game */
  cardsPerPlayer: number;

  /** Grid dimensions */
  gridSize: { rows: number; cols: number };

  /** Number of chips in a sequence */
  sequenceLength: number;

  /** Number of sequences needed to win */
  sequencesToWin: number;

  /** Enable debug mode */
  debugMode: boolean;

  /** Enable state persistence */
  enableStorage: boolean;
}

export const DEFAULT_CONFIG: IGameConfig = {
  cardsPerPlayer: 7,
  gridSize: { rows: 10, cols: 10 },
  sequenceLength: 5,
  sequencesToWin: 2,
  debugMode: false,
  enableStorage: false,
};
