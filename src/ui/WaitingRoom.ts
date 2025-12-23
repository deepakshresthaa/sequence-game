/**
 * WaitingRoom
 *
 * UI component shown after creating or joining a game.
 * Displays:
 * - Game code
 * - Host player name
 * - Guest player name (when joined)
 * - Start Game button (host only, appears when both players present)
 *
 * Phase 3 (US1): Create game waiting room
 * Phase 4 (US2): Join game waiting room
 * Phase 5 (US3): Start game button
 */

export interface WaitingRoomState {
  gameCode: string;
  playerName: string;
  opponentName?: string;
  isHost: boolean;
  canStart: boolean;
}

export class WaitingRoom {
  private container: HTMLElement;
  private state: WaitingRoomState;
  private onStartGame?: () => void;

  constructor(containerId: string) {
    const element = document.getElementById(containerId);
    if (!element) {
      throw new Error(`Container element with id "${containerId}" not found`);
    }
    this.container = element;

    this.state = {
      gameCode: '',
      playerName: '',
      isHost: false,
      canStart: false
    };
  }

  /**
   * Update waiting room state
   */
  setState(state: Partial<WaitingRoomState>): void {
    this.state = { ...this.state, ...state };
    this.render();
  }

  /**
   * Render the waiting room
   */
  render(): void {
    const { gameCode, playerName, opponentName, isHost, canStart } = this.state;

    this.container.innerHTML = `
      <div class="waiting-room-container">
        <div class="waiting-room-header">
          <h1>Waiting Room</h1>
          <div class="game-code-display">
            <label>Game Code:</label>
            <div class="game-code">${gameCode}</div>
            <button id="copy-code-btn" class="btn-icon" title="Copy game code">
              📋
            </button>
          </div>
        </div>

        <div class="waiting-room-content">
          <div class="players-list">
            <!-- Host Player -->
            <div class="player-item ${isHost ? 'you' : ''}">
              <div class="player-avatar">👤</div>
              <div class="player-info">
                <div class="player-name">${isHost ? playerName : (opponentName || 'Waiting...')}</div>
                <div class="player-role">Host ${isHost ? '(You)' : ''}</div>
              </div>
              <div class="player-status ${isHost || opponentName ? 'connected' : 'waiting'}">
                ${isHost || opponentName ? '✓ Connected' : 'Waiting...'}
              </div>
            </div>

            <!-- Guest Player -->
            <div class="player-item ${!isHost ? 'you' : ''}">
              <div class="player-avatar">👤</div>
              <div class="player-info">
                <div class="player-name">${!isHost ? playerName : (opponentName || 'Waiting for player...')}</div>
                <div class="player-role">Guest ${!isHost ? '(You)' : ''}</div>
              </div>
              <div class="player-status ${!isHost || opponentName ? 'connected' : 'waiting'}">
                ${!isHost || opponentName ? '✓ Connected' : 'Waiting...'}
              </div>
            </div>
          </div>

          ${opponentName ? `
            <div class="ready-message">
              ✅ Both players connected!
            </div>
          ` : `
            <div class="waiting-message">
              ⏳ Waiting for opponent to join...
              <br>
              <small>Share the game code: <strong>${gameCode}</strong></small>
            </div>
          `}

          ${isHost && canStart ? `
            <button id="start-game-btn" class="btn btn-primary btn-large">
              Start Game
            </button>
          ` : ''}
        </div>

        <div class="waiting-room-footer">
          <button id="leave-game-btn" class="btn btn-text">
            Leave Game
          </button>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  /**
   * Attach event listeners
   */
  private attachEventListeners(): void {
    // Copy game code button
    const copyBtn = document.getElementById('copy-code-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        this.copyGameCode();
      });
    }

    // Start game button (Phase 5)
    const startBtn = document.getElementById('start-game-btn');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        if (this.onStartGame) {
          this.onStartGame();
        }
      });
    }

    // Leave game button
    const leaveBtn = document.getElementById('leave-game-btn');
    if (leaveBtn) {
      leaveBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to leave the game?')) {
          window.location.reload();
        }
      });
    }
  }

  /**
   * Copy game code to clipboard
   */
  private async copyGameCode(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.state.gameCode);
      this.showMessage('Game code copied to clipboard!');
    } catch (error) {
      console.error('Failed to copy game code:', error);
      this.showMessage('Failed to copy game code');
    }
  }

  /**
   * Show temporary message
   */
  private showMessage(message: string): void {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'toast-message';
    messageDiv.textContent = message;

    this.container.appendChild(messageDiv);

    setTimeout(() => {
      messageDiv.classList.add('show');
    }, 10);

    setTimeout(() => {
      messageDiv.classList.remove('show');
      setTimeout(() => messageDiv.remove(), 300);
    }, 2000);
  }

  /**
   * Register start game callback
   */
  setOnStartGame(callback: () => void): void {
    this.onStartGame = callback;
  }

  /**
   * Hide the waiting room
   */
  hide(): void {
    this.container.style.display = 'none';
  }

  /**
   * Show the waiting room
   */
  show(): void {
    this.container.style.display = 'block';
  }
}
