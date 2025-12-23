/**
 * Integration Tests for Board Visualization
 * Tests the complete board rendering flow from data to DOM
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createBoard, setChip } from '../../src/game/Board';
import { BoardRenderer } from '../../src/ui/BoardRenderer';

describe('Board Visualization Integration', () => {
  let container: HTMLElement;
  let renderer: BoardRenderer;

  beforeEach(() => {
    // Create a fresh DOM container for each test
    container = document.createElement('div');
    container.id = 'game-board';
    document.body.appendChild(container);

    renderer = new BoardRenderer(container);
  });

  it('should render 10x10 grid of positions', () => {
    const board = createBoard();

    renderer.render(board);

    // Should have 100 board positions (10x10)
    const positions = container.querySelectorAll('.board-position');
    expect(positions).toHaveLength(100);
  });

  it('should render board in correct grid structure', () => {
    const board = createBoard();

    renderer.render(board);

    const rows = container.querySelectorAll('.board-row');
    expect(rows).toHaveLength(10);

    rows.forEach(row => {
      const cells = row.querySelectorAll('.board-position');
      expect(cells).toHaveLength(10);
    });
  });

  it('should display card IDs at positions', () => {
    const board = createBoard();

    renderer.render(board);

    // Check known positions have card labels
    const position01 = container.querySelector('[data-row="0"][data-col="1"]');
    expect(position01?.textContent).toContain('2♠'); // spades-2

    const position10 = container.querySelector('[data-row="1"][data-col="0"]');
    expect(position10?.textContent).toContain('6♣'); // clubs-6
  });

  it('should mark corner positions with special class', () => {
    const board = createBoard();

    renderer.render(board);

    const corner00 = container.querySelector('[data-row="0"][data-col="0"]');
    const corner09 = container.querySelector('[data-row="0"][data-col="9"]');
    const corner90 = container.querySelector('[data-row="9"][data-col="0"]');
    const corner99 = container.querySelector('[data-row="9"][data-col="9"]');

    expect(corner00?.classList.contains('corner')).toBe(true);
    expect(corner09?.classList.contains('corner')).toBe(true);
    expect(corner90?.classList.contains('corner')).toBe(true);
    expect(corner99?.classList.contains('corner')).toBe(true);
  });

  it('should display chips when placed on board', () => {
    const board = createBoard();
    const boardWithChip = setChip(board, 5, 5, 'blue');

    renderer.render(boardWithChip);

    const position55 = container.querySelector('[data-row="5"][data-col="5"]');
    const chip = position55?.querySelector('.chip');

    expect(chip).toBeTruthy();
    expect(chip?.classList.contains('chip-blue')).toBe(true);
  });

  it('should clear previous render before rendering new board', () => {
    const board1 = createBoard();
    const board2 = setChip(board1, 3, 3, 'green');

    // First render
    renderer.render(board1);
    let positions = container.querySelectorAll('.board-position');
    expect(positions).toHaveLength(100);

    // Second render should replace, not append
    renderer.render(board2);
    positions = container.querySelectorAll('.board-position');
    expect(positions).toHaveLength(100); // Still 100, not 200
  });

  it('should add data attributes for row and col', () => {
    const board = createBoard();

    renderer.render(board);

    const position37 = container.querySelector('[data-row="3"][data-col="7"]');
    expect(position37).toBeTruthy();
    expect(position37?.getAttribute('data-row')).toBe('3');
    expect(position37?.getAttribute('data-col')).toBe('7');
  });

  it('should be responsive and fit container', () => {
    const board = createBoard();

    renderer.render(board);

    const boardElement = container.querySelector('.board-grid');
    expect(boardElement).toBeTruthy();

    // Should have CSS class for responsive styling
    expect(boardElement?.classList.contains('board-grid')).toBe(true);
  });
});
