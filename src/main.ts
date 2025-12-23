import { createBoard } from './game/Board';
import { BoardRenderer } from './ui/BoardRenderer';
import { createPlayer, addCardToHand } from './game/Player';
import { createDeck, shuffleDeck, dealCards } from './game/Card';
import { CardHandRenderer } from './ui/CardHandRenderer';
import { CARDS_PER_PLAYER_2P } from './utils/Constants';
import type { Player } from './game/Player';

console.log('Sequence Game - Hot Seat Mode');

// Game state
let currentPlayers: Player[] = [];
let selectedCardId: string | null = null;

// Entry point for game initialization
function initializeGame() {
  const app = document.getElementById('app');
  if (!app) {
    console.error('App container not found');
    return;
  }

  console.log('Game initialized successfully');

  // Initialize and render game board
  const boardContainer = document.getElementById('game-board');
  if (boardContainer) {
    const board = createBoard();
    const boardRenderer = new BoardRenderer(boardContainer);
    boardRenderer.render(board);
    console.log('Game board rendered');
  } else {
    console.error('Game board container not found');
  }

  // Create and deal cards to players
  const deck = shuffleDeck(createDeck());
  const { hands } = dealCards(deck, 2, CARDS_PER_PLAYER_2P);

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

  // Render player hands
  renderPlayerHands();

  // Display turn indicator
  const turnIndicator = document.getElementById('turn-indicator');
  if (turnIndicator) {
    turnIndicator.textContent = `${player1.name}'s Turn (${player1.color})`;
  }
}

/**
 * Render player hands to the DOM
 */
function renderPlayerHands() {
  const player1Container = document.getElementById('player1-hand');
  const player2Container = document.getElementById('player2-hand');

  if (player1Container && currentPlayers[0]) {
    const player1Renderer = new CardHandRenderer(player1Container);
    player1Renderer.render(currentPlayers[0].hand);

    // Handle card selection for player 1
    player1Renderer.onCardSelected((cardId) => {
      selectedCardId = cardId;
      if (cardId) {
        console.log(`Player 1 selected card: ${cardId}`);
      } else {
        console.log('Player 1 deselected card');
      }
    });
  }

  if (player2Container && currentPlayers[1]) {
    const player2Renderer = new CardHandRenderer(player2Container);
    player2Renderer.render(currentPlayers[1].hand);

    // Handle card selection for player 2
    player2Renderer.onCardSelected((cardId) => {
      selectedCardId = cardId;
      if (cardId) {
        console.log(`Player 2 selected card: ${cardId}`);
      } else {
        console.log('Player 2 deselected card');
      }
    });
  }
}

// Initialize game when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeGame);
} else {
  initializeGame();
}
