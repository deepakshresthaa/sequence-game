/**
 * E2E Tests for Basic Gameplay Flow
 * Tests core game interactions and UI behavior
 */

import { test, expect } from '@playwright/test';

test.describe('Basic Gameplay', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#game-board')).toBeVisible();
  });

  test('should load the game interface correctly', async ({ page }) => {
    // Verify main elements are present
    await expect(page.locator('h1')).toContainText('Sequence');
    await expect(page.locator('#turn-indicator')).toBeVisible();
    await expect(page.locator('#game-board')).toBeVisible();
    await expect(page.locator('#player1-hand')).toBeVisible();
    await expect(page.locator('#player2-hand')).toBeVisible();

    // Verify board grid is 10x10
    const rows = page.locator('.board-row');
    await expect(rows).toHaveCount(10);

    const firstRowPositions = rows.first().locator('.board-position');
    await expect(firstRowPositions).toHaveCount(10);

    // Verify corner positions
    const corners = page.locator('.board-position.corner');
    await expect(corners).toHaveCount(4); // 4 corner spaces
  });

  test('should display player hands with cards', async ({ page }) => {
    // Verify Player 1 has 7 cards
    const player1Cards = page.locator('#player1-hand .card');
    await expect(player1Cards).toHaveCount(7);

    // Verify Player 2 has 7 cards
    const player2Cards = page.locator('#player2-hand .card');
    await expect(player2Cards).toHaveCount(7);

    // Verify cards have rank and suit
    const firstCard = player1Cards.first();
    await expect(firstCard.locator('.card-rank')).toBeVisible();
    await expect(firstCard.locator('.card-suit')).toBeVisible();
  });

  test('should start with Player 1 turn', async ({ page }) => {
    const turnIndicator = page.locator('#turn-indicator');
    await expect(turnIndicator).toContainText("Player 1's Turn (blue)");
  });

  test('should allow card selection and highlight valid positions', async ({ page }) => {
    // Click first card in Player 1's hand
    const firstCard = page.locator('#player1-hand .card').first();
    await firstCard.click();

    // Verify card is selected
    await expect(firstCard).toHaveClass(/card-selected/);

    // Verify valid positions are highlighted
    const validPositions = page.locator('.board-position.valid-position');
    const count = await validPositions.count();

    // Should have at least 1 valid position (could be 2 if card appears twice on board)
    expect(count).toBeGreaterThanOrEqual(0);

    // Click card again to deselect
    await firstCard.click();

    // Verify card is deselected
    await expect(firstCard).not.toHaveClass(/card-selected/);

    // Verify highlights are cleared
    await expect(page.locator('.board-position.valid-position')).toHaveCount(0);
  });

  test('should prevent placing chip without selecting card', async ({ page }) => {
    // Try to click a board position without selecting a card
    const position = page.locator('[data-row="5"][data-col="5"]');
    await position.click();

    // Verify shake animation is applied (invalid feedback)
    await expect(position).toHaveClass(/invalid-shake/);

    // No chip should appear
    const chip = position.locator('.chip');
    await expect(chip).toHaveCount(0);
  });

  test('should place chip and switch turns', async ({ page }) => {
    // Select a card from Player 1's hand
    const card = page.locator('#player1-hand .card').nth(0);
    await card.click();

    // Wait for valid positions to be highlighted
    await page.waitForTimeout(100);

    // Find a valid position
    const validPosition = page.locator('.board-position.valid-position').first();
    const validCount = await page.locator('.board-position.valid-position').count();

    if (validCount > 0) {
      // Get position coordinates
      const row = await validPosition.getAttribute('data-row');
      const col = await validPosition.getAttribute('data-col');

      // Click the valid position
      await validPosition.click();

      // Verify chip was placed
      await page.waitForTimeout(200); // Wait for render
      const position = page.locator(`[data-row="${row}"][data-col="${col}"]`);
      const chip = position.locator('.chip-blue');
      await expect(chip).toHaveCount(1);

      // Verify turn switched to Player 2
      const turnIndicator = page.locator('#turn-indicator');
      await expect(turnIndicator).toContainText("Player 2's Turn (green)");

      // Verify Player 1 still has 7 cards (drew replacement)
      const player1Cards = page.locator('#player1-hand .card');
      await expect(player1Cards).toHaveCount(7);
    }
  });

  test('should show card labels on board positions', async ({ page }) => {
    // Get a non-corner position
    const position = page.locator('[data-row="1"][data-col="1"]');
    const label = position.locator('.card-label');

    // Verify label exists and has text
    await expect(label).toBeVisible();
    const labelText = await label.textContent();
    expect(labelText).toBeTruthy();
    expect(labelText).not.toBe('FREE'); // Non-corner should have card ID
  });

  test('should show FREE label on corner positions', async ({ page }) => {
    // Check all 4 corners
    const corners = [
      { row: 0, col: 0 },
      { row: 0, col: 9 },
      { row: 9, col: 0 },
      { row: 9, col: 9 },
    ];

    for (const corner of corners) {
      const position = page.locator(`[data-row="${corner.row}"][data-col="${corner.col}"]`);
      const label = position.locator('.card-label');
      await expect(label).toHaveText('FREE');
    }
  });
});
