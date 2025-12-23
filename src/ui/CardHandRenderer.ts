/**
 * CardHandRenderer Module
 * Handles rendering player's card hand to the DOM
 */

import type { Card } from '../game/Card';

/**
 * Convert card to displayable text with suit symbols
 * @param card Card to format
 * @returns Display text with suit symbol
 */
function formatCard(card: Card): { rank: string; suit: string; suitSymbol: string } {
  const suitSymbols: Record<string, string> = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠',
  };

  return {
    rank: card.rank,
    suit: card.suit,
    suitSymbol: suitSymbols[card.suit] || '',
  };
}

/**
 * Check if suit is red (hearts or diamonds)
 * @param suit Card suit
 * @returns true if suit is red
 */
function isRedSuit(suit: string): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

/**
 * CardHandRenderer class for rendering card hands to DOM
 */
export class CardHandRenderer {
  private container: HTMLElement;
  private selectedCardId: string | null = null;
  private selectionCallback: ((cardId: string | null) => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  /**
   * Render cards to the DOM
   * @param cards Array of cards to render
   */
  render(cards: Card[]): void {
    // Clear previous content and selection
    this.container.innerHTML = '';
    this.selectedCardId = null;

    // Create card elements
    cards.forEach(card => {
      const cardElement = this.createCardElement(card);
      this.container.appendChild(cardElement);
    });
  }

  /**
   * Create a card DOM element
   * @param card Card to create element for
   * @returns Card HTML element
   */
  private createCardElement(card: Card): HTMLElement {
    const cardElement = document.createElement('div');
    cardElement.className = 'card card-clickable';
    cardElement.setAttribute('data-card-id', card.id);

    // Add color class
    const colorClass = isRedSuit(card.suit) ? 'card-red' : 'card-black';
    cardElement.classList.add(colorClass);

    // Format card display
    const { rank, suitSymbol } = formatCard(card);

    // Accessibility: Make card keyboard focusable
    cardElement.setAttribute('tabindex', '0');
    cardElement.setAttribute('role', 'button');

    // Accessibility: Add descriptive aria-label
    let ariaLabel = `${rank} of ${card.suit}`;
    if (rank === 'J') {
      const isWild = card.suit === 'hearts' || card.suit === 'diamonds';
      ariaLabel += isWild ? ' - Wild card, place anywhere' : ' - Remove opponent chip';
    }
    cardElement.setAttribute('aria-label', ariaLabel);
    cardElement.setAttribute('aria-pressed', 'false');

    // Create card content
    const rankElement = document.createElement('span');
    rankElement.className = 'card-rank';
    rankElement.textContent = rank;

    const suitElement = document.createElement('span');
    suitElement.className = 'card-suit';
    suitElement.textContent = suitSymbol;

    cardElement.appendChild(rankElement);
    cardElement.appendChild(suitElement);

    // Add special indicator for Jack cards
    if (rank === 'J') {
      const jackBadge = document.createElement('div');
      jackBadge.className = 'jack-badge';

      // Two-Eyed Jacks (hearts, diamonds) = WILD
      // One-Eyed Jacks (spades, clubs) = REMOVE
      const badgeText = (card.suit === 'hearts' || card.suit === 'diamonds') ? 'WILD' : 'REMOVE';
      jackBadge.textContent = badgeText;

      cardElement.appendChild(jackBadge);
      cardElement.classList.add('card-jack');
    }

    // Add click handler
    cardElement.addEventListener('click', () => {
      this.handleCardClick(card.id);
    });

    // Add keyboard handler (Enter or Space)
    cardElement.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); // Prevent page scroll on Space
        this.handleCardClick(card.id);
      }
    });

    // Add touch handler for better mobile support
    cardElement.addEventListener('touchstart', (e: TouchEvent) => {
      e.preventDefault(); // Prevent ghost click
    }, { passive: false });

    cardElement.addEventListener('touchend', (e: TouchEvent) => {
      e.preventDefault();
      this.handleCardClick(card.id);
    }, { passive: false });

    return cardElement;
  }

  /**
   * Handle card click event
   * @param cardId ID of clicked card
   */
  private handleCardClick(cardId: string): void {
    if (this.selectedCardId === cardId) {
      // Deselect if clicking same card
      this.clearSelection();
      if (this.selectionCallback) {
        this.selectionCallback(null);
      }
    } else {
      // Select new card
      this.highlightCard(cardId);
      if (this.selectionCallback) {
        this.selectionCallback(cardId);
      }
    }
  }

  /**
   * Highlight a specific card
   * @param cardId Card ID to highlight
   */
  highlightCard(cardId: string): void {
    // Clear previous selection
    this.clearSelection();

    // Highlight selected card
    const cardElement = this.container.querySelector(`[data-card-id="${cardId}"]`);
    if (cardElement) {
      cardElement.classList.add('card-selected');
      cardElement.setAttribute('aria-pressed', 'true'); // Accessibility
      this.selectedCardId = cardId;
    }
  }

  /**
   * Clear all card selections
   */
  clearSelection(): void {
    const selectedCards = this.container.querySelectorAll('.card-selected');
    selectedCards.forEach(card => {
      card.classList.remove('card-selected');
      card.setAttribute('aria-pressed', 'false'); // Accessibility
    });
    this.selectedCardId = null;
  }

  /**
   * Register callback for card selection events
   * @param callback Function to call when card is selected/deselected
   */
  onCardSelected(callback: (cardId: string | null) => void): void {
    this.selectionCallback = callback;
  }
}
