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
 * Position interface for highlighting
 */
export interface Position {
  row: number;
  col: number;
}

/**
 * BoardRenderer class for rendering board to DOM
 */
export class BoardRenderer {
  private container: HTMLElement;
  private clickHandler: ((row: number, col: number) => void) | null = null;
  private lastPlacedChip: { row: number; col: number } | null = null;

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
        const isCorner = isCornerPosition(row, col);
        if (isCorner) {
          positionElement.classList.add('corner');
        }

        // Accessibility: Make position keyboard focusable
        if (!isCorner) {
          positionElement.setAttribute('tabindex', '0');
          positionElement.setAttribute('role', 'button');

          // Accessibility: Add descriptive aria-label
          const cardText = formatCardId(position.cardId);
          let ariaLabel = `Position Row ${row + 1} Column ${col + 1}, ${cardText}`;
          if (position.chip) {
            ariaLabel += `, occupied by ${position.chip} chip`;
          } else {
            ariaLabel += `, empty`;
          }
          positionElement.setAttribute('aria-label', ariaLabel);
        }

        // Add click handler
        positionElement.addEventListener('click', () => {
          if (this.clickHandler) {
            this.clickHandler(row, col);
          }
        });

        // Add keyboard handler (Enter or Space)
        positionElement.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault(); // Prevent page scroll on Space
            if (this.clickHandler) {
              this.clickHandler(row, col);
            }
          }
        });

        // Add touch handlers for better mobile support
        positionElement.addEventListener('touchstart', (e: TouchEvent) => {
          e.preventDefault(); // Prevent ghost click
        }, { passive: false });

        positionElement.addEventListener('touchend', (e: TouchEvent) => {
          e.preventDefault();
          if (this.clickHandler) {
            this.clickHandler(row, col);
          }
        }, { passive: false });

        // Display card ID
        const cardLabel = document.createElement('span');
        cardLabel.className = 'card-label';
        cardLabel.textContent = formatCardId(position.cardId);
        positionElement.appendChild(cardLabel);

        // Display chip if present
        if (position.chip) {
          const chipElement = document.createElement('div');
          chipElement.className = `chip chip-${position.chip}`;

          // Add animation class only to newly placed chip
          if (this.lastPlacedChip && this.lastPlacedChip.row === row && this.lastPlacedChip.col === col) {
            chipElement.classList.add('chip-new');
            // Clear the last placed chip marker after animation
            setTimeout(() => {
              this.lastPlacedChip = null;
            }, 300);
          }

          positionElement.appendChild(chipElement);
        }

        rowElement.appendChild(positionElement);
      }

      boardGrid.appendChild(rowElement);
    }

    this.container.appendChild(boardGrid);
  }

  /**
   * Highlight valid positions on the board
   * @param positions Array of positions to highlight
   */
  highlightPositions(positions: Position[]): void {
    // Clear previous highlights
    this.clearHighlights();

    // Add highlight class to valid positions
    positions.forEach(({ row, col }) => {
      const positionElement = this.container.querySelector(
        `[data-row="${row}"][data-col="${col}"]`
      );
      if (positionElement) {
        positionElement.classList.add('valid-position');
      }
    });
  }

  /**
   * Clear all position highlights
   */
  clearHighlights(): void {
    const highlightedPositions = this.container.querySelectorAll('.valid-position');
    highlightedPositions.forEach(element => {
      element.classList.remove('valid-position');
    });
  }

  /**
   * Mark a chip as newly placed (for animation)
   * @param row Row of the new chip
   * @param col Column of the new chip
   */
  markChipAsNew(row: number, col: number): void {
    this.lastPlacedChip = { row, col };
  }

  /**
   * Register callback for position click events
   * @param handler Function to call when a position is clicked
   */
  onPositionClick(handler: (row: number, col: number) => void): void {
    this.clickHandler = handler;
  }

  /**
   * Highlight completed sequences on the board
   * @param sequences Array of sequences to highlight
   */
  highlightSequences(sequences: Array<{positions: Position[]}>): void {
    // Clear previous sequence highlights
    const sequenceElements = this.container.querySelectorAll('.sequence-highlight');
    sequenceElements.forEach(el => el.classList.remove('sequence-highlight'));

    // Add highlight to sequence positions
    sequences.forEach(sequence => {
      sequence.positions.forEach(({ row, col }) => {
        const positionElement = this.container.querySelector(
          `[data-row="${row}"][data-col="${col}"]`
        );
        if (positionElement) {
          positionElement.classList.add('sequence-highlight');
        }
      });
    });
  }
}
