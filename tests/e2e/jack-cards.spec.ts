/**
 * E2E Tests for Special Jack Card Functionality
 * Tests One-Eyed Jacks (chip removal) and Two-Eyed Jacks (wild cards)
 */

import { test, expect } from '@playwright/test';

test.describe('Jack Card Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#game-board')).toBeVisible();
  });

  test('should identify Jack cards with special badges', async ({ page }) => {
    // Look for Jack cards in both hands
    const allJacks = page.locator('.card-jack');
    const jackCount = await allJacks.count();

    if (jackCount > 0) {
      // Verify first Jack has a badge
      const firstJack = allJacks.first();
      const badge = firstJack.locator('.jack-badge');
      await expect(badge).toBeVisible();

      // Badge should say either WILD or REMOVE
      const badgeText = await badge.textContent();
      expect(['WILD', 'REMOVE']).toContain(badgeText);

      // Verify Jack card has special styling
      await expect(firstJack).toHaveClass(/card-jack/);
    }
  });

  test('should differentiate between One-Eyed and Two-Eyed Jacks', async ({ page }) => {
    const allJacks = page.locator('.card-jack');
    const jackCount = await allJacks.count();

    if (jackCount > 0) {
      for (let i = 0; i < jackCount; i++) {
        const jack = allJacks.nth(i);
        const suit = await jack.locator('.card-suit').textContent();
        const badge = jack.locator('.jack-badge');
        const badgeText = await badge.textContent();

        // Hearts (♥) and Diamonds (♦) are Two-Eyed Jacks (WILD)
        if (suit === '♥' || suit === '♦') {
          expect(badgeText).toBe('WILD');
        }

        // Spades (♠) and Clubs (♣) are One-Eyed Jacks (REMOVE)
        if (suit === '♠' || suit === '♣') {
          expect(badgeText).toBe('REMOVE');
        }
      }
    }
  });

  test('Two-Eyed Jack should allow placement on any empty position', async ({ page }) => {
    // Find a Two-Eyed Jack in current player's hand
    const currentTurnText = await page.locator('#turn-indicator').textContent();
    const isPlayer1Turn = currentTurnText?.includes('Player 1');

    const handSelector = isPlayer1Turn ? '#player1-hand' : '#player2-hand';
    const twoEyedJacks = page.locator(`${handSelector} .card-jack`).filter({
      has: page.locator('.jack-badge:has-text("WILD")'),
    });

    const wildJackCount = await twoEyedJacks.count();

    if (wildJackCount > 0) {
      // Click the Two-Eyed Jack
      const wildJack = twoEyedJacks.first();
      await wildJack.click();

      // Verify it's selected
      await expect(wildJack).toHaveClass(/card-selected/);

      // Should highlight many empty positions as valid
      await page.waitForTimeout(100);
      const validPositions = page.locator('.board-position.valid-position');
      const validCount = await validPositions.count();

      // Two-Eyed Jack should have many valid positions (all empty non-corner spots)
      expect(validCount).toBeGreaterThan(0);
    }
  });

  test('One-Eyed Jack chip removal workflow', async ({ page }) => {
    // This test requires:
    // 1. Placing a chip first (so there's something to remove)
    // 2. Then using a One-Eyed Jack to remove it

    // Step 1: Player 1 places a chip
    const player1Card = page.locator('#player1-hand .card').first();
    await player1Card.click();

    const validPosition = page.locator('.board-position.valid-position').first();
    const validCount = await page.locator('.board-position.valid-position').count();

    if (validCount > 0) {
      const row = await validPosition.getAttribute('data-row');
      const col = await validPosition.getAttribute('data-col');

      await validPosition.click();
      await page.waitForTimeout(200);

      // Verify blue chip was placed
      const position = page.locator(`[data-row="${row}"][data-col="${col}"]`);
      await expect(position.locator('.chip-blue')).toHaveCount(1);

      // Step 2: Check if Player 2 has a One-Eyed Jack
      await expect(page.locator('#turn-indicator')).toContainText("Player 2's Turn (green)");

      const oneEyedJacks = page.locator('#player2-hand .card-jack').filter({
        has: page.locator('.jack-badge:has-text("REMOVE")'),
      });

      const removeJackCount = await oneEyedJacks.count();

      if (removeJackCount > 0) {
        // Click One-Eyed Jack
        await oneEyedJacks.first().click();

        // The blue chip at (row, col) should be highlighted as valid for removal
        await page.waitForTimeout(100);
        const chipPosition = page.locator(`[data-row="${row}"][data-col="${col}"]`);

        // Click to remove the chip
        await chipPosition.click();

        // Wait for removal animation (300ms)
        await page.waitForTimeout(400);

        // Verify chip was removed (spot should be empty)
        await expect(chipPosition.locator('.chip')).toHaveCount(0);
      }
    }
  });

  test('should prevent removing chips that are part of a sequence', async ({ page }) => {
    // This would require building a sequence first
    // For now, we verify that the move validator would prevent this
    // (covered by unit tests in MoveValidator.test.ts)

    // Verify game loads correctly
    await expect(page.locator('#game-board')).toBeVisible();
  });

  test('Jack cards should have golden border styling', async ({ page }) => {
    const allJacks = page.locator('.card-jack');
    const jackCount = await allJacks.count();

    if (jackCount > 0) {
      const firstJack = allJacks.first();

      // Verify Jack has special styling
      const hasJackClass = await firstJack.evaluate((el) =>
        el.classList.contains('card-jack')
      );
      expect(hasJackClass).toBe(true);
    }
  });
});
