/**
 * Unit Tests for CardHandRenderer Module
 * Following TDD methodology: Write tests first, then implement
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { CardHandRenderer } from '../../src/ui/CardHandRenderer';
import { createCard } from '../../src/game/Card';
import type { Card } from '../../src/game/Card';

describe('CardHandRenderer Creation', () => {
  it('should create renderer with container element', () => {
    const container = document.createElement('div');
    const renderer = new CardHandRenderer(container);

    expect(renderer).toBeTruthy();
  });
});

describe('Card Hand Rendering', () => {
  let container: HTMLElement;
  let renderer: CardHandRenderer;
  let sampleHand: Card[];

  beforeEach(() => {
    container = document.createElement('div');
    renderer = new CardHandRenderer(container);

    sampleHand = [
      createCard('hearts', 'A'),
      createCard('diamonds', 'K'),
      createCard('clubs', '10'),
      createCard('spades', 'Q'),
      createCard('hearts', '7'),
    ];
  });

  it('should render all cards in hand', () => {
    renderer.render(sampleHand);

    const cardElements = container.querySelectorAll('.card');
    expect(cardElements).toHaveLength(5);
  });

  it('should display card suit and rank', () => {
    renderer.render(sampleHand);

    const firstCard = container.querySelector('[data-card-id="hearts-A"]');
    expect(firstCard?.textContent).toContain('A');
    expect(firstCard?.textContent).toContain('♥');
  });

  it('should add data-card-id attribute to each card', () => {
    renderer.render(sampleHand);

    const card1 = container.querySelector('[data-card-id="hearts-A"]');
    const card2 = container.querySelector('[data-card-id="diamonds-K"]');
    const card3 = container.querySelector('[data-card-id="clubs-10"]');

    expect(card1).toBeTruthy();
    expect(card2).toBeTruthy();
    expect(card3).toBeTruthy();
  });

  it('should clear previous render before rendering new hand', () => {
    renderer.render(sampleHand);
    let cards = container.querySelectorAll('.card');
    expect(cards).toHaveLength(5);

    const newHand = [createCard('hearts', '2'), createCard('spades', '3')];
    renderer.render(newHand);
    cards = container.querySelectorAll('.card');

    expect(cards).toHaveLength(2); // Not 7
  });

  it('should render empty hand without errors', () => {
    renderer.render([]);

    const cards = container.querySelectorAll('.card');
    expect(cards).toHaveLength(0);
  });

  it('should add clickable class to cards', () => {
    renderer.render(sampleHand);

    const cards = container.querySelectorAll('.card');
    cards.forEach(card => {
      expect(card.classList.contains('card-clickable')).toBe(true);
    });
  });
});

describe('Card Selection', () => {
  let container: HTMLElement;
  let renderer: CardHandRenderer;
  let sampleHand: Card[];

  beforeEach(() => {
    container = document.createElement('div');
    renderer = new CardHandRenderer(container);

    sampleHand = [
      createCard('hearts', 'A'),
      createCard('diamonds', 'K'),
      createCard('clubs', '10'),
    ];

    renderer.render(sampleHand);
  });

  it('should highlight selected card', () => {
    renderer.highlightCard('hearts-A');

    const selectedCard = container.querySelector('[data-card-id="hearts-A"]');
    expect(selectedCard?.classList.contains('card-selected')).toBe(true);
  });

  it('should remove highlight from previously selected card', () => {
    renderer.highlightCard('hearts-A');
    renderer.highlightCard('diamonds-K');

    const card1 = container.querySelector('[data-card-id="hearts-A"]');
    const card2 = container.querySelector('[data-card-id="diamonds-K"]');

    expect(card1?.classList.contains('card-selected')).toBe(false);
    expect(card2?.classList.contains('card-selected')).toBe(true);
  });

  it('should handle highlighting non-existent card gracefully', () => {
    expect(() => {
      renderer.highlightCard('spades-J');
    }).not.toThrow();

    const cards = container.querySelectorAll('.card-selected');
    expect(cards).toHaveLength(0);
  });

  it('should clear all selections', () => {
    renderer.highlightCard('hearts-A');

    renderer.clearSelection();

    const selectedCards = container.querySelectorAll('.card-selected');
    expect(selectedCards).toHaveLength(0);
  });

  it('should handle clearing selection when none selected', () => {
    expect(() => {
      renderer.clearSelection();
    }).not.toThrow();
  });
});

describe('Card Suit Styling', () => {
  let container: HTMLElement;
  let renderer: CardHandRenderer;

  beforeEach(() => {
    container = document.createElement('div');
    renderer = new CardHandRenderer(container);
  });

  it('should add red color class for hearts', () => {
    const hand = [createCard('hearts', 'A')];
    renderer.render(hand);

    const card = container.querySelector('[data-card-id="hearts-A"]');
    expect(card?.classList.contains('card-red')).toBe(true);
  });

  it('should add red color class for diamonds', () => {
    const hand = [createCard('diamonds', 'K')];
    renderer.render(hand);

    const card = container.querySelector('[data-card-id="diamonds-K"]');
    expect(card?.classList.contains('card-red')).toBe(true);
  });

  it('should add black color class for clubs', () => {
    const hand = [createCard('clubs', '10')];
    renderer.render(hand);

    const card = container.querySelector('[data-card-id="clubs-10"]');
    expect(card?.classList.contains('card-black')).toBe(true);
  });

  it('should add black color class for spades', () => {
    const hand = [createCard('spades', 'Q')];
    renderer.render(hand);

    const card = container.querySelector('[data-card-id="spades-Q"]');
    expect(card?.classList.contains('card-black')).toBe(true);
  });
});
