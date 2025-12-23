import { createBoard, setChip, removeChip } from './game/Board';
import type { Board } from './game/Board';
import { BoardRenderer } from './ui/BoardRenderer';
import { createPlayer, addCardToHand, removeCardFromHand } from './game/Player';
import type { Player } from './game/Player';
import { createDeck, shuffleDeck, dealCards } from './game/Card';
import { CardHandRenderer } from './ui/CardHandRenderer';
import { canPlaceChip, getValidPositions, isDeadCard } from './rules/MoveValidator';
import { isOneEyedJack } from './game/Card';
import { detectSequences, getWinner } from './game/SequenceDetector';
import type { Sequence } from './game/SequenceDetector';
import { CARDS_PER_PLAYER_2P } from './utils/Constants';
import type { ChipColor } from './utils/Constants';
import { GameClient } from './network/GameClient';
import { LobbyScreen } from './ui/LobbyScreen';
import { WaitingRoom } from './ui/WaitingRoom';

console.log('Sequence Game - Multiplayer Network Play');

// Multiplayer networking
let gameClient: GameClient;
let lobbyScreen: LobbyScreen;
let waitingRoom: WaitingRoom;
let isMultiplayerMode = false;
let currentPlayerIndex: 0 | 1 = 0;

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
function initializeGame(serverGameState?: any) {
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

  let hands: any[][];

  // Use server-provided cards if available (multiplayer), otherwise deal locally (single-player)
  if (serverGameState && serverGameState.players) {
    // Multiplayer: Use server-dealt cards
    hands = [
      serverGameState.players[0].hand,
      serverGameState.players[1].hand
    ];
    remainingDeck = serverGameState.deck || [];
    console.log('Using server-dealt cards');
  } else {
    // Single-player/local: Deal cards locally
    const deck = shuffleDeck(createDeck());
    const { hands: dealtHands, remainingDeck: deckRemaining } = dealCards(deck, 2, CARDS_PER_PLAYER_2P);
    hands = dealtHands;
    remainingDeck = deckRemaining;
    console.log('Using locally-dealt cards');
  }

  // Create players with server-provided names if available
  const player1Name = serverGameState?.players?.[0]?.name || 'Player 1';
  const player2Name = serverGameState?.players?.[1]?.name || 'Player 2';

  let player1 = createPlayer(1, player1Name);
  let player2 = createPlayer(2, player2Name);

  // Add dealt cards to player hands
  hands[0].forEach(card => {
    player1 = addCardToHand(player1, card);
  });
  hands[1].forEach(card => {
    player2 = addCardToHand(player2, card);
  });

  currentPlayers = [player1, player2];
  currentTurn = serverGameState?.currentTurn ?? 0;

  // Render player hands
  renderPlayerHands();
  updateTurnIndicator();

  // Update dead card UI for both players
  updateDeadCardUI(0);
  updateDeadCardUI(1);
}

/**
 * Render player hands to the DOM
 */
function renderPlayerHands() {
  const player1Container = document.getElementById('player1-hand');
  const player2Container = document.getElementById('player2-hand');
  const playerHandsContainer = document.getElementById('player-hands');

  if (isMultiplayerMode) {
    // Add multiplayer class to center the visible hand
    if (playerHandsContainer) {
      playerHandsContainer.classList.add('multiplayer-mode');
    }

    // MULTIPLAYER MODE: Only render and show current player's hand
    if (currentPlayerIndex === 0) {
      // I'm player 0 (host) - only show player 1 hand (my hand)
      const player1Area = player1Container?.parentElement;
      const player2Area = player2Container?.parentElement;

      if (player1Container && player1Area) {
        player1Area.style.display = 'flex';
        player1Container.style.display = 'block';
        player1Renderer = new CardHandRenderer(player1Container);
        player1Renderer.render(currentPlayers[0].hand);
        player1Renderer.onCardSelected((cardId) => {
          if (currentTurn === 0) {
            handleCardSelection(cardId);
          }
        });
      }

      // Hide player 2 area AND hand (opponent) - don't render it at all
      if (player2Container && player2Area) {
        player2Area.style.display = 'none';
        player2Container.style.display = 'none';
        player2Container.innerHTML = ''; // Clear any previous content
      }
    } else {
      // I'm player 1 (guest) - only show player 2 hand (my hand)
      const player1Area = player1Container?.parentElement;
      const player2Area = player2Container?.parentElement;

      if (player2Container && player2Area) {
        player2Area.style.display = 'flex';
        player2Container.style.display = 'block';
        player2Renderer = new CardHandRenderer(player2Container);
        player2Renderer.render(currentPlayers[1].hand);
        player2Renderer.onCardSelected((cardId) => {
          if (currentTurn === 1) {
            handleCardSelection(cardId);
          }
        });
      }

      // Hide player 1 area AND hand (opponent) - don't render it at all
      if (player1Container && player1Area) {
        player1Area.style.display = 'none';
        player1Container.style.display = 'none';
        player1Container.innerHTML = ''; // Clear any previous content
      }
    }
  } else {
    // HOT-SEAT MODE: Show both hands
    // Remove multiplayer class
    if (playerHandsContainer) {
      playerHandsContainer.classList.remove('multiplayer-mode');
    }

    // Show both player areas
    const player1Area = player1Container?.parentElement;
    const player2Area = player2Container?.parentElement;
    if (player1Area) player1Area.style.display = 'flex';
    if (player2Area) player2Area.style.display = 'flex';

    if (player1Container) player1Container.style.display = 'block';
    if (player2Container) player2Container.style.display = 'block';

    if (player1Container && currentPlayers[0]) {
      player1Renderer = new CardHandRenderer(player1Container);
      player1Renderer.render(currentPlayers[0].hand);
      player1Renderer.onCardSelected((cardId) => {
        if (currentTurn === 0) {
          handleCardSelection(cardId);
        }
      });
    }

    if (player2Container && currentPlayers[1]) {
      player2Renderer = new CardHandRenderer(player2Container);
      player2Renderer.render(currentPlayers[1].hand);
      player2Renderer.onCardSelected((cardId) => {
        if (currentTurn === 1) {
          handleCardSelection(cardId);
        }
      });
    }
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

  // Update turn instruction
  updateTurnIndicator();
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

  // In multiplayer mode, only allow moves on your turn
  if (isMultiplayerMode && currentTurn !== currentPlayerIndex) {
    console.log('Not your turn!');
    showInvalidFeedback(row, col);
    return;
  }

  // Capture the selected card ID for use in callbacks (TypeScript null check)
  const cardId = selectedCardId;
  const currentPlayer = currentPlayers[currentTurn];

  // Check if move is valid
  if (!canPlaceChip(gameBoard, cardId, row, col, currentPlayer.color)) {
    console.log('Invalid move');
    showInvalidFeedback(row, col);
    return;
  }

  // Check if One-Eyed Jack (chip removal)
  const isRemovalCard = isOneEyedJack(cardId);

  // MULTIPLAYER MODE: Send move to server
  if (isMultiplayerMode && gameClient) {
    const moveType = isRemovalCard ? 'remove_chip' : 'place_chip';
    console.log(`Sending move to server: ${moveType} at (${row}, ${col})`);
    gameClient.makeMove(moveType, cardId, { row, col });
    // Server will broadcast move_made, which we'll handle to update UI
    return;
  }

  // HOT-SEAT MODE: Apply move immediately (original logic)
  if (isRemovalCard) {
    // Remove opponent chip with animation
    const positionElement = document.querySelector(
      `[data-row="${row}"][data-col="${col}"]`
    );
    const chipElement = positionElement?.querySelector('.chip');

    if (chipElement) {
      chipElement.classList.add('chip-removing');
      // Wait for animation before removing from state
      setTimeout(() => {
        // Remove the chip (leave spot empty)
        gameBoard = removeChip(gameBoard, row, col);

        // Complete the move after removal
        completeMoveAndCheckWin(row, col, currentPlayer, cardId);
      }, 300);
      return; // Important: prevent further execution
    } else {
      // No chip to remove, just complete the move
      gameBoard = removeChip(gameBoard, row, col);
      completeMoveAndCheckWin(row, col, currentPlayer, cardId);
      return; // Important: prevent further execution
    }
  }

  // Place chip on board (only reached if NOT a removal card)
  gameBoard = setChip(gameBoard, row, col, currentPlayer.color);

  // Mark chip as new for animation
  boardRenderer.markChipAsNew(row, col);

  completeMoveAndCheckWin(row, col, currentPlayer, cardId);
}

/**
 * Complete the move and check for win condition
 */
function completeMoveAndCheckWin(row: number, col: number, player: Player, cardId: string) {
  // Remove card from player's hand
  currentPlayers[currentTurn] = removeCardFromHand(player, cardId);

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

  // Detect sequences after chip placement/removal
  const sequences = detectSequences(gameBoard);

  // Highlight detected sequences
  if (sequences.length > 0) {
    boardRenderer.highlightSequences(sequences);
  }

  // Check for winner
  const winner = getWinner(sequences);
  if (winner) {
    showWinnerModal(winner);
    return; // Stop game flow
  }

  // Switch turn
  currentTurn = currentTurn === 0 ? 1 : 0;
  updateTurnIndicator();

  // Update dead card UI for the new current player
  updateDeadCardUI(currentTurn);

  console.log(`Move completed at (${row}, ${col})`);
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
  const currentPlayer = currentPlayers[currentTurn]; // Player who just moved
  const renderer = currentTurn === 0 ? player1Renderer : player2Renderer;

  if (renderer) {
    renderer.render(currentPlayer.hand);

    // Re-attach selection handler
    renderer.onCardSelected((cardId) => {
      if ((currentTurn === 0 && renderer === player1Renderer) ||
          (currentTurn === 1 && renderer === player2Renderer)) {
        // This is their hand, allow selection
        handleCardSelection(cardId);
      }
    });

    // Update dead card UI for the player who just moved
    updateDeadCardUI(currentTurn);
  }
}

/**
 * Update turn indicator and instruction
 */
function updateTurnIndicator() {
  const turnIndicator = document.getElementById('turn-indicator');
  if (turnIndicator) {
    const currentPlayer = currentPlayers[currentTurn];
    turnIndicator.textContent = `${currentPlayer.name}'s Turn (${currentPlayer.color})`;
  }

  // Update turn instruction
  const turnInstruction = document.getElementById('turn-instruction');
  if (turnInstruction) {
    const instruction = selectedCardId ? 'Place your chip on the board' : 'Select a card from your hand';
    turnInstruction.textContent = instruction;
  }
}

/**
 * Show winner modal
 */
function showWinnerModal(winner: ChipColor) {
  // Get the winning player
  const winningPlayer = currentPlayers.find(p => p.color === winner);
  if (!winningPlayer) return;

  // Create modal
  const modal = document.createElement('div');
  modal.className = 'winner-modal';

  const modalContent = document.createElement('div');
  modalContent.className = 'winner-modal-content';

  const title = document.createElement('h2');
  title.textContent = '🎉 Winner! 🎉';

  const message = document.createElement('p');
  message.textContent = `${winningPlayer.name} (${winner}) wins with 2 sequences!`;

  const newGameButton = document.createElement('button');
  newGameButton.textContent = 'New Game';
  newGameButton.addEventListener('click', () => {
    window.location.reload(); // Simple reload for now
  });

  modalContent.appendChild(title);
  modalContent.appendChild(message);
  modalContent.appendChild(newGameButton);
  modal.appendChild(modalContent);

  document.body.appendChild(modal);
}

/**
 * Update dead card UI for a player
 * @param playerIndex Player index (0 or 1)
 */
function updateDeadCardUI(playerIndex: number) {
  const player = currentPlayers[playerIndex];
  const deadCardArea = document.getElementById(`player${playerIndex + 1}-dead-cards`);

  if (!deadCardArea || !player) return;

  // Find dead cards in player's hand
  const deadCards = player.hand.filter(card => isDeadCard(gameBoard, card.id));

  if (deadCards.length === 0) {
    // No dead cards - hide the area
    deadCardArea.classList.remove('visible');
    deadCardArea.innerHTML = '';
    return;
  }

  // Show dead card area
  deadCardArea.classList.add('visible');
  deadCardArea.innerHTML = '';

  // Add message
  const message = document.createElement('div');
  message.className = 'dead-card-message';
  message.textContent = `Dead Card${deadCards.length > 1 ? 's' : ''} (all positions occupied)`;
  deadCardArea.appendChild(message);

  // Add dead card list
  const deadCardList = document.createElement('div');
  deadCardList.className = 'dead-card-list';

  deadCards.forEach(card => {
    const deadCardItem = document.createElement('div');
    deadCardItem.className = 'dead-card-item';

    const cardName = document.createElement('span');
    cardName.className = 'dead-card-name';
    const suitSymbols: Record<string, string> = {
      hearts: '♥',
      diamonds: '♦',
      clubs: '♣',
      spades: '♠',
    };
    cardName.textContent = `${card.rank}${suitSymbols[card.suit]}`;

    const discardButton = document.createElement('button');
    discardButton.className = 'discard-button';
    discardButton.textContent = 'Discard';
    discardButton.setAttribute('aria-label', `Discard ${card.rank} of ${card.suit}`);

    // Add discard handler
    discardButton.addEventListener('click', () => {
      handleDiscardDeadCard(playerIndex, card.id);
    });

    deadCardItem.appendChild(cardName);
    deadCardItem.appendChild(discardButton);
    deadCardList.appendChild(deadCardItem);
  });

  deadCardArea.appendChild(deadCardList);
}

/**
 * Handle discarding a dead card
 * @param playerIndex Player index (0 or 1)
 * @param cardId Card ID to discard
 */
function handleDiscardDeadCard(playerIndex: number, cardId: string) {
  // Only allow current player to discard
  if (playerIndex !== currentTurn) {
    console.log('Not your turn to discard');
    return;
  }

  // Verify the card is actually dead
  if (!isDeadCard(gameBoard, cardId)) {
    console.log('Card is not dead');
    return;
  }

  // Remove card from player's hand
  currentPlayers[playerIndex] = removeCardFromHand(currentPlayers[playerIndex], cardId);

  // Draw new card if deck has cards
  if (remainingDeck.length > 0) {
    const newCard = remainingDeck.shift();
    currentPlayers[playerIndex] = addCardToHand(currentPlayers[playerIndex], newCard!);
  }

  // Clear selection if the discarded card was selected
  if (selectedCardId === cardId) {
    selectedCardId = null;
    boardRenderer.clearHighlights();
  }

  // Re-render the current player's hand
  const renderer = playerIndex === 0 ? player1Renderer : player2Renderer;
  if (renderer) {
    renderer.render(currentPlayers[playerIndex].hand);
  }

  // Update dead card UI
  updateDeadCardUI(playerIndex);
  updateTurnIndicator();

  console.log(`Dead card ${cardId} discarded and new card drawn`);
}

/**
 * Initialize multiplayer mode (Phase 3)
 */
async function initializeMultiplayer() {
  console.log('Initializing multiplayer mode...');

  // Initialize GameClient
  gameClient = new GameClient();

  try {
    await gameClient.connect();
    console.log('Connected to game server');
  } catch (error) {
    console.error('Failed to connect to game server:', error);
    alert('Failed to connect to game server. Please make sure the server is running.');
    return;
  }

  // Initialize UI components
  lobbyScreen = new LobbyScreen('lobby-container');
  waitingRoom = new WaitingRoom('waiting-room-container');

  // Initially hide game board and waiting room, show lobby
  const gameContainer = document.getElementById('game-container');
  const waitingContainer = document.getElementById('waiting-room-container');

  if (gameContainer) gameContainer.style.display = 'none';
  if (waitingContainer) waitingContainer.style.display = 'none';

  // Show lobby screen
  lobbyScreen.render();
  lobbyScreen.show();

  // Handle create game
  lobbyScreen.setOnCreateGame((playerName) => {
    console.log(`Creating game for player: ${playerName}`);
    gameClient.createGame(playerName);
  });

  // Handle join game (Phase 4)
  lobbyScreen.setOnJoinGame((gameCode, playerName) => {
    console.log(`Joining game ${gameCode} as ${playerName}`);

    // Check for existing session token for reconnection
    const savedGameCode = localStorage.getItem('game_code');
    const sessionToken = savedGameCode === gameCode ? localStorage.getItem('session_token') : null;

    gameClient.joinGame(gameCode, playerName, sessionToken || undefined);
  });

  // Handle game_created event (T029 - Store session token)
  gameClient.on('game_created', (payload: any) => {
    console.log('Game created:', payload);

    // Store session token in LocalStorage for reconnection (T029)
    localStorage.setItem('session_token', payload.sessionToken);
    localStorage.setItem('game_code', payload.gameCode);
    localStorage.setItem('player_name', payload.playerName);

    console.log('Session token stored in LocalStorage');

    // Store player index
    currentPlayerIndex = payload.playerIndex;
    isMultiplayerMode = true;

    // Hide lobby, show waiting room
    lobbyScreen.hide();

    waitingRoom.setState({
      gameCode: payload.gameCode,
      playerName: payload.playerName,
      isHost: true,
      canStart: false
    });

    // Wire up start game button
    waitingRoom.setOnStartGame(() => {
      console.log('Starting game...');
      gameClient.startGame();
    });

    waitingRoom.show();
  });

  // Handle player_joined event (Phase 4)
  gameClient.on('player_joined', (payload: any) => {
    console.log('Player joined:', payload);

    // Store session token if this is us joining
    if (payload.playerIndex === 1) {
      // This is the guest who just joined
      localStorage.setItem('session_token', payload.sessionToken);
      localStorage.setItem('game_code', payload.gameCode);
      localStorage.setItem('player_name', payload.playerName);

      currentPlayerIndex = payload.playerIndex;
      isMultiplayerMode = true;

      // Hide lobby, show waiting room
      lobbyScreen.hide();

      waitingRoom.setState({
        gameCode: payload.gameCode,
        playerName: payload.playerName,
        opponentName: payload.opponentName,
        isHost: false,
        canStart: false
      });

      waitingRoom.show();
    } else {
      // Host receiving notification that guest joined
      console.log(`${payload.playerName} joined the game`);

      waitingRoom.setState({
        gameCode: payload.gameCode || localStorage.getItem('game_code') || '',
        playerName: localStorage.getItem('player_name') || payload.opponentName,
        opponentName: payload.playerName,
        isHost: true,
        canStart: true // Now host can start the game
      });
    }
  });

  // Handle game_started event (Phase 5)
  gameClient.on('game_started', (payload: any) => {
    console.log('Game started:', payload);

    // Update player index from server (CRITICAL for hand privacy)
    currentPlayerIndex = payload.yourPlayerIndex;

    // Hide waiting room, show game board
    waitingRoom.hide();
    const gameContainer = document.getElementById('game-container');
    if (gameContainer) gameContainer.style.display = 'block';

    // Initialize game with server-provided game state (cards dealt on server)
    initializeGame(payload.gameState);

    console.log(`Game started! You are player ${payload.yourPlayerIndex}`);
  });

  // Handle move_made event (Phase 5 - T059)
  gameClient.on('move_made', (payload: any) => {
    console.log('Move received from server:', payload);
    const { move, currentTurn: serverTurn } = payload;
    const { playerIndex, moveType, cardId, position } = move;

    // Apply the move to local game state
    if (moveType === 'place_chip') {
      gameBoard = setChip(gameBoard, position.row, position.col,
        currentPlayers[playerIndex].color);

      // Mark chip as new for animation
      boardRenderer.markChipAsNew(position.row, position.col);
    } else if (moveType === 'remove_chip') {
      // Apply removal with animation
      const positionElement = document.querySelector(
        `[data-row="${position.row}"][data-col="${position.col}"]`
      );
      const chipElement = positionElement?.querySelector('.chip');

      if (chipElement) {
        chipElement.classList.add('chip-removing');
        setTimeout(() => {
          gameBoard = removeChip(gameBoard, position.row, position.col);
          boardRenderer.render(gameBoard);
          boardRenderer.onPositionClick(handleBoardClick);
        }, 300);
      } else {
        gameBoard = removeChip(gameBoard, position.row, position.col);
      }
    }

    // Remove card from player's hand and draw new card
    currentPlayers[playerIndex] = removeCardFromHand(currentPlayers[playerIndex], cardId);
    if (remainingDeck.length > 0) {
      const newCard = remainingDeck.shift();
      currentPlayers[playerIndex] = addCardToHand(currentPlayers[playerIndex], newCard!);
    }

    // Clear selection and highlights if this was my move
    if (playerIndex === currentPlayerIndex) {
      selectedCardId = null;
      boardRenderer.clearHighlights();
    }

    // Re-render board and hands
    boardRenderer.render(gameBoard);
    boardRenderer.onPositionClick(handleBoardClick);
    renderPlayerHands();

    // Detect sequences after chip placement/removal
    const sequences = detectSequences(gameBoard);
    if (sequences.length > 0) {
      boardRenderer.highlightSequences(sequences);
    }

    // Check for winner
    const winner = getWinner(sequences);
    if (winner) {
      // Report winner to server (server will broadcast game_ended to both players)
      const winnerPlayerIndex = winner === 'blue' ? 0 : 1;
      gameClient.reportGameEnd(winner, winnerPlayerIndex);
      // Don't show modal yet - wait for server's game_ended event
      return;
    }

    // Update turn from server
    currentTurn = serverTurn;
    updateTurnIndicator();

    // Update dead card UI for the new current player
    updateDeadCardUI(currentTurn);

    console.log(`Move applied: Player ${playerIndex} ${moveType} at (${position?.row}, ${position?.col})`);
  });

  // Handle game_ended event (Phase 5 - T060)
  gameClient.on('game_ended', (payload: any) => {
    console.log('Game ended:', payload);
    const { winner, winnerName, reason } = payload;

    // Show winner modal to both players
    showWinnerModal(winner);

    console.log(`Game ended! Winner: ${winnerName} (${winner}). Reason: ${reason}`);
  });

  // Handle errors
  gameClient.on('error', (payload: any) => {
    console.error('Game error:', payload);
    alert(`Error: ${payload.message}`);
  });
}

// Initialize multiplayer when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeMultiplayer);
} else {
  initializeMultiplayer();
}

// Wire up New Game button
const newGameBtn = document.getElementById('new-game');
if (newGameBtn) {
  newGameBtn.addEventListener('click', () => {
    window.location.reload();
  });
}
