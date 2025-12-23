import { createBoard, setChip, removeChip } from './game/Board';
import type { Board } from './game/Board';
import { BoardRenderer } from './ui/BoardRenderer';
import { createPlayer, addCardToHand, removeCardFromHand } from './game/Player';
import type { Player } from './game/Player';
import { createDeck, shuffleDeck, dealCards } from './game/Card';
import { CardHandRenderer } from './ui/CardHandRenderer';
import { canPlaceChip, getValidPositions, isDeadCard } from './rules/MoveValidator';
import { CARDS_PER_PLAYER_2P } from './utils/Constants';

console.log('Sequence Game - Hot Seat Mode');

// Game state
let gameBoard: Board;
let boardRenderer: BoardRenderer;
let player1Renderer: CardHandRenderer;
let player2Renderer: CardHandRenderer;
let currentPlayers: Player[] = [];
let currentTurn: number = 0; // 0 or 1
let selectedCardId: string | null = null;
let remainingDeck: any[] = [];

// Entry point for game initialization
function initializeGame() {
  const app = document.getElementById('app');
  if (!app) {
    console.error('App container not found');
    return;
  }

  console.log('Game initialized successfully');

  // Initialize game board
  gameBoard = createBoard();

  const boardContainer = document.getElementById('game-board');
  if (boardContainer) {
    boardRenderer = new BoardRenderer(boardContainer);
    boardRenderer.render(gameBoard);

    // Set up board click handler
    boardRenderer.onPositionClick(handleBoardClick);

    console.log('Game board rendered');
  } else {
    console.error('Game board container not found');
    return;
  }

  // Create and deal cards to players
  const deck = shuffleDeck(createDeck());
  const { hands, remainingDeck: deckRemaining } = dealCards(deck, 2, CARDS_PER_PLAYER_2P);
  remainingDeck = deckRemaining;

  // Create players
  let player1 = createPlayer(1, 'Player 1');
  let player2 = createPlayer(2, 'Player 2');

  // Add dealt cards to player hands
  hands[0].forEach(card => {
    player1 = addCardToHand(player1, card);
  });
  hands[1].forEach(card => {
    player2 = addCardToHand(player2, card);
  });

  currentPlayers = [player1, player2];
  currentTurn = 0;

  // Render player hands
  renderPlayerHands();
  updateTurnIndicator();
}

/**
 * Render player hands to the DOM
 */
function renderPlayerHands() {
  const player1Container = document.getElementById('player1-hand');
  const player2Container = document.getElementById('player2-hand');

  if (player1Container && currentPlayers[0]) {
    player1Renderer = new CardHandRenderer(player1Container);
    player1Renderer.render(currentPlayers[0].hand);

    // Handle card selection for player 1
    player1Renderer.onCardSelected((cardId) => {
      if (currentTurn === 0) {
        handleCardSelection(cardId);
      }
    });
  }

  if (player2Container && currentPlayers[1]) {
    player2Renderer = new CardHandRenderer(player2Container);
    player2Renderer.render(currentPlayers[1].hand);

    // Handle card selection for player 2
    player2Renderer.onCardSelected((cardId) => {
      if (currentTurn === 1) {
        handleCardSelection(cardId);
      }
    });
  }
}

/**
 * Handle card selection
 */
function handleCardSelection(cardId: string | null) {
  selectedCardId = cardId;

  if (cardId) {
    console.log(`Card selected: ${cardId}`);

    // Get valid positions for this card
    const currentPlayer = currentPlayers[currentTurn];
    const validPositions = getValidPositions(gameBoard, cardId, currentPlayer.color);

    // Highlight valid positions
    boardRenderer.highlightPositions(validPositions);
  } else {
    console.log('Card deselected');

    // Clear highlights
    boardRenderer.clearHighlights();
  }
}

/**
 * Handle board position click
 */
function handleBoardClick(row: number, col: number) {
  if (!selectedCardId) {
    console.log('No card selected');
    showInvalidFeedback(row, col);
    return;
  }

  const currentPlayer = currentPlayers[currentTurn];

  // Check if move is valid
  if (!canPlaceChip(gameBoard, selectedCardId, row, col, currentPlayer.color)) {
    console.log('Invalid move');
    showInvalidFeedback(row, col);
    return;
  }

  // Place chip on board
  gameBoard = setChip(gameBoard, row, col, currentPlayer.color);

  // Remove card from player's hand
  currentPlayers[currentTurn] = removeCardFromHand(currentPlayer, selectedCardId);

  // Draw new card if deck has cards
  if (remainingDeck.length > 0) {
    const newCard = remainingDeck.shift();
    currentPlayers[currentTurn] = addCardToHand(currentPlayers[currentTurn], newCard!);
  }

  // Clear selection and highlights
  selectedCardId = null;
  boardRenderer.clearHighlights();

  // Re-render board and current player's hand
  boardRenderer.render(gameBoard);
  // Re-attach board click handler after re-render
  boardRenderer.onPositionClick(handleBoardClick);
  renderCurrentPlayerHand();

  // Switch turn
  currentTurn = currentTurn === 0 ? 1 : 0;
  updateTurnIndicator();

  console.log(`Chip placed at (${row}, ${col})`);
}

/**
 * Show invalid move feedback
 */
function showInvalidFeedback(row: number, col: number) {
  const positionElement = document.querySelector(
    `[data-row="${row}"][data-col="${col}"]`
  );

  if (positionElement) {
    positionElement.classList.add('invalid-shake');
    setTimeout(() => {
      positionElement.classList.remove('invalid-shake');
    }, 500);
  }
}

/**
 * Re-render only the current player's hand
 */
function renderCurrentPlayerHand() {
  const currentPlayer = currentPlayers[currentTurn === 0 ? 1 : 0]; // Previous player (just moved)
  const renderer = currentTurn === 0 ? player2Renderer : player1Renderer;

  if (renderer) {
    renderer.render(currentPlayer.hand);

    // Re-attach selection handler
    renderer.onCardSelected((cardId) => {
      if ((currentTurn === 0 && renderer === player2Renderer) ||
          (currentTurn === 1 && renderer === player1Renderer)) {
        return; // Not their turn
      }
      handleCardSelection(cardId);
    });
  }
}

/**
 * Update turn indicator
 */
function updateTurnIndicator() {
  const turnIndicator = document.getElementById('turn-indicator');
  if (turnIndicator) {
    const currentPlayer = currentPlayers[currentTurn];
    turnIndicator.textContent = `${currentPlayer.name}'s Turn (${currentPlayer.color})`;
  }
}

// Initialize game when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeGame);
} else {
  initializeGame();
}
