/**
 * LobbyScreen
 *
 * UI component for the main lobby where players can:
 * - Create a new game
 * - Join an existing game (Phase 4)
 * - Browse active games (Phase 7)
 *
 * Phase 3 (US1): Create Game functionality only
 */

export class LobbyScreen {
  private container: HTMLElement;
  private onCreateGame?: (playerName: string) => void;
  private onJoinGame?: (gameCode: string, playerName: string) => void;

  constructor(containerId: string) {
    const element = document.getElementById(containerId);
    if (!element) {
      throw new Error(`Container element with id "${containerId}" not found`);
    }
    this.container = element;
  }

  /**
   * Render the lobby screen
   */
  render(): void {
    this.container.innerHTML = `
      <div class="lobby-container">
        <div class="lobby-header">
          <h1>Sequence Game</h1>
          <p class="subtitle">Multiplayer Card Game</p>
        </div>

        <div class="lobby-content">
          <!-- Create Game Section -->
          <div class="lobby-section">
            <h2>Create New Game</h2>
            <div class="form-group">
              <label for="create-player-name">Your Name:</label>
              <input
                type="text"
                id="create-player-name"
                class="player-name-input"
                placeholder="Enter your name"
                maxlength="20"
                autocomplete="off"
              />
              <small class="input-help">1-20 characters, letters and numbers only</small>
            </div>
            <button id="create-game-btn" class="btn btn-primary">
              Create Game
            </button>
          </div>

          <!-- Join Game Section (Phase 4) -->
          <div class="lobby-section">
            <h2>Join Existing Game</h2>
            <div class="form-group">
              <label for="join-game-code">Game Code:</label>
              <input
                type="text"
                id="join-game-code"
                class="game-code-input"
                placeholder="Enter 6-character code"
                maxlength="6"
                autocomplete="off"
                style="text-transform: uppercase;"
              />
            </div>
            <div class="form-group">
              <label for="join-player-name">Your Name:</label>
              <input
                type="text"
                id="join-player-name"
                class="player-name-input"
                placeholder="Enter your name"
                maxlength="20"
                autocomplete="off"
              />
            </div>
            <button id="join-game-btn" class="btn btn-secondary">
              Join Game
            </button>
          </div>
        </div>

        <div class="lobby-footer">
          <p class="version">v1.0.0</p>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  /**
   * Attach event listeners to UI elements
   */
  private attachEventListeners(): void {
    const createBtn = document.getElementById('create-game-btn');
    const createNameInput = document.getElementById('create-player-name') as HTMLInputElement;

    if (createBtn && createNameInput) {
      // Create game button click
      createBtn.addEventListener('click', () => {
        const playerName = createNameInput.value.trim();

        if (!playerName) {
          this.showError('Please enter your name');
          return;
        }

        if (playerName.length < 1 || playerName.length > 20) {
          this.showError('Name must be 1-20 characters');
          return;
        }

        if (!/^[a-zA-Z0-9 ]+$/.test(playerName)) {
          this.showError('Name must contain only letters, numbers, and spaces');
          return;
        }

        if (this.onCreateGame) {
          this.onCreateGame(playerName);
        }
      });

      // Enter key in name input
      createNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          createBtn.click();
        }
      });
    }

    // Join game handlers
    const joinBtn = document.getElementById('join-game-btn');
    const joinCodeInput = document.getElementById('join-game-code') as HTMLInputElement;
    const joinNameInput = document.getElementById('join-player-name') as HTMLInputElement;

    if (joinBtn && joinCodeInput && joinNameInput) {
      // Join game button click
      joinBtn.addEventListener('click', () => {
        const gameCode = joinCodeInput.value.trim().toUpperCase();
        const playerName = joinNameInput.value.trim();

        // Validate game code
        if (!gameCode) {
          this.showError('Please enter a game code');
          return;
        }

        if (gameCode.length !== 6) {
          this.showError('Game code must be exactly 6 characters');
          return;
        }

        if (!/^[A-Z0-9]{6}$/.test(gameCode)) {
          this.showError('Game code must contain only letters and numbers');
          return;
        }

        // Validate player name
        if (!playerName) {
          this.showError('Please enter your name');
          return;
        }

        if (playerName.length < 1 || playerName.length > 20) {
          this.showError('Name must be 1-20 characters');
          return;
        }

        if (!/^[a-zA-Z0-9 ]+$/.test(playerName)) {
          this.showError('Name must contain only letters, numbers, and spaces');
          return;
        }

        if (this.onJoinGame) {
          this.onJoinGame(gameCode, playerName);
        }
      });

      // Enter key in game code input
      joinCodeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          joinNameInput.focus();
        }
      });

      // Enter key in name input
      joinNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          joinBtn.click();
        }
      });

      // Auto-uppercase game code input
      joinCodeInput.addEventListener('input', () => {
        joinCodeInput.value = joinCodeInput.value.toUpperCase();
      });
    }
  }

  /**
   * Show error message
   */
  private showError(message: string): void {
    // Remove any existing error
    const existingError = this.container.querySelector('.error-message');
    if (existingError) {
      existingError.remove();
    }

    // Create and show new error
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;

    const lobbyContent = this.container.querySelector('.lobby-content');
    if (lobbyContent) {
      lobbyContent.insertBefore(errorDiv, lobbyContent.firstChild);
    }

    // Auto-remove after 5 seconds
    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  }

  /**
   * Register create game callback
   */
  setOnCreateGame(callback: (playerName: string) => void): void {
    this.onCreateGame = callback;
  }

  /**
   * Register join game callback (Phase 4)
   */
  setOnJoinGame(callback: (gameCode: string, playerName: string) => void): void {
    this.onJoinGame = callback;
  }

  /**
   * Hide the lobby screen
   */
  hide(): void {
    this.container.style.display = 'none';
  }

  /**
   * Show the lobby screen
   */
  show(): void {
    this.container.style.display = 'block';
  }

  /**
   * Clear input fields
   */
  clearInputs(): void {
    const createNameInput = document.getElementById('create-player-name') as HTMLInputElement;
    if (createNameInput) {
      createNameInput.value = '';
    }
  }
}
