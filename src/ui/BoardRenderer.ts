/**
 * BoardRenderer Module
 * Handles rendering the game board to the DOM
 */

import type { Board } from '../game/Board';
import { isCornerPosition } from '../utils/BoardLayout';

/**
 * Convert card ID to displayable text with suit symbols
 * @param cardId Card ID (e.g., "hearts-A", "spades-10")
 * @returns Display text with suit symbol (e.g., "A♥", "10♠")
 */
function formatCardId(cardId: string | null): string {
  if (!cardId) return 'FREE';

  const [suit, rank] = cardId.split('-');

  // Suit symbols
  const suitSymbols: Record<string, string> = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠',
  };

  return `${rank}${suitSymbols[suit] || ''}`;
}

/**
 * BoardRenderer class for rendering board to DOM
 */
export class BoardRenderer {
  private container: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Render the board to the DOM
   * @param board Board state to render
   */
  render(board: Board): void {
    // Clear previous content
    this.container.innerHTML = '';

    // Create board grid container
    const boardGrid = document.createElement('div');
    boardGrid.className = 'board-grid';

    // Create 10x10 grid
    for (let row = 0; row < 10; row++) {
      const rowElement = document.createElement('div');
      rowElement.className = 'board-row';

      for (let col = 0; col < 10; col++) {
        const position = board.positions[row][col];

        // Create position element
        const positionElement = document.createElement('div');
        positionElement.className = 'board-position';
        positionElement.setAttribute('data-row', String(row));
        positionElement.setAttribute('data-col', String(col));

        // Add corner class if applicable
        if (isCornerPosition(row, col)) {
          positionElement.classList.add('corner');
        }

        // Display card ID
        const cardLabel = document.createElement('span');
        cardLabel.className = 'card-label';
        cardLabel.textContent = formatCardId(position.cardId);
        positionElement.appendChild(cardLabel);

        // Display chip if present
        if (position.chip) {
          const chipElement = document.createElement('div');
          chipElement.className = `chip chip-${position.chip}`;
          positionElement.appendChild(chipElement);
        }

        rowElement.appendChild(positionElement);
      }

      boardGrid.appendChild(rowElement);
    }

    this.container.appendChild(boardGrid);
  }
}
