/**
 * Integration Tests for Card Hand Interaction
 * Tests the complete card hand display and selection flow
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createCard } from '../../src/game/Card';
import { CardHandRenderer } from '../../src/ui/CardHandRenderer';
import type { Card } from '../../src/game/Card';

describe('Card Hand Interaction Integration', () => {
  let container: HTMLElement;
  let renderer: CardHandRenderer;
  let sampleHand: Card[];

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'player-hand';
    document.body.appendChild(container);

    renderer = new CardHandRenderer(container);

    sampleHand = [
      createCard('hearts', 'A'),
      createCard('diamonds', 'K'),
      createCard('clubs', '10'),
      createCard('spades', 'Q'),
      createCard('hearts', '7'),
      createCard('diamonds', '3'),
      createCard('clubs', 'J'),
    ];
  });

  it('should display 7-card hand for player', () => {
    renderer.render(sampleHand);

    const cards = container.querySelectorAll('.card');
    expect(cards).toHaveLength(7);
  });

  it('should make all cards clickable', () => {
    renderer.render(sampleHand);

    const cards = container.querySelectorAll('.card');
    cards.forEach(card => {
      expect(card.classList.contains('card-clickable')).toBe(true);
    });
  });

  it('should select card when clicked', () => {
    renderer.render(sampleHand);

    const card = container.querySelector('[data-card-id="hearts-A"]') as HTMLElement;
    card.click();

    expect(card.classList.contains('card-selected')).toBe(true);
  });

  it('should deselect card when clicked again', () => {
    renderer.render(sampleHand);

    const card = container.querySelector('[data-card-id="hearts-A"]') as HTMLElement;

    // First click - select
    card.click();
    expect(card.classList.contains('card-selected')).toBe(true);

    // Second click - deselect
    card.click();
    expect(card.classList.contains('card-selected')).toBe(false);
  });

  it('should switch selection when different card clicked', () => {
    renderer.render(sampleHand);

    const card1 = container.querySelector('[data-card-id="hearts-A"]') as HTMLElement;
    const card2 = container.querySelector('[data-card-id="diamonds-K"]') as HTMLElement;

    // Select first card
    card1.click();
    expect(card1.classList.contains('card-selected')).toBe(true);

    // Select second card - first should deselect
    card2.click();
    expect(card1.classList.contains('card-selected')).toBe(false);
    expect(card2.classList.contains('card-selected')).toBe(true);
  });

  it('should display card with readable suit symbols', () => {
    renderer.render(sampleHand);

    const heartsCard = container.querySelector('[data-card-id="hearts-A"]');
    const diamondsCard = container.querySelector('[data-card-id="diamonds-K"]');
    const clubsCard = container.querySelector('[data-card-id="clubs-10"]');
    const spadesCard = container.querySelector('[data-card-id="spades-Q"]');

    expect(heartsCard?.textContent).toContain('♥');
    expect(diamondsCard?.textContent).toContain('♦');
    expect(clubsCard?.textContent).toContain('♣');
    expect(spadesCard?.textContent).toContain('♠');
  });

  it('should display both rank and suit on each card', () => {
    renderer.render(sampleHand);

    const card = container.querySelector('[data-card-id="hearts-A"]');
    const text = card?.textContent || '';

    expect(text).toContain('A');
    expect(text).toContain('♥');
  });

  it('should emit selection event when card selected', () => {
    let selectedCardId: string | null = null;

    renderer.render(sampleHand);
    renderer.onCardSelected((cardId) => {
      selectedCardId = cardId;
    });

    const card = container.querySelector('[data-card-id="hearts-A"]') as HTMLElement;
    card.click();

    expect(selectedCardId).toBe('hearts-A');
  });

  it('should emit null when card deselected', () => {
    let selectedCardId: string | null = null;

    renderer.render(sampleHand);
    renderer.onCardSelected((cardId) => {
      selectedCardId = cardId;
    });

    const card = container.querySelector('[data-card-id="hearts-A"]') as HTMLElement;

    // Select
    card.click();
    expect(selectedCardId).toBe('hearts-A');

    // Deselect
    card.click();
    expect(selectedCardId).toBeNull();
  });

  it('should handle re-rendering with new hand', () => {
    renderer.render(sampleHand);
    expect(container.querySelectorAll('.card')).toHaveLength(7);

    const newHand = [
      createCard('hearts', '2'),
      createCard('spades', '5'),
      createCard('diamonds', '9'),
    ];

    renderer.render(newHand);
    const cards = container.querySelectorAll('.card');

    expect(cards).toHaveLength(3);
    expect(container.querySelector('[data-card-id="hearts-2"]')).toBeTruthy();
  });

  it('should clear selection when hand is re-rendered', () => {
    renderer.render(sampleHand);

    const card = container.querySelector('[data-card-id="hearts-A"]') as HTMLElement;
    card.click();
    expect(card.classList.contains('card-selected')).toBe(true);

    // Re-render with same hand
    renderer.render(sampleHand);

    const selectedCards = container.querySelectorAll('.card-selected');
    expect(selectedCards).toHaveLength(0);
  });
});
