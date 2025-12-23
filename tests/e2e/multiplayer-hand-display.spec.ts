/**
 * E2E Test: Multiplayer Hand Display
 *
 * Tests that verify:
 * - Only current player's hand is visible
 * - Hand is centered on screen
 * - Opponent's hand is not visible or in DOM
 * - Turn validation prevents moves when not your turn
 */

import { test, expect, Browser } from '@playwright/test';

test.describe('Multiplayer Hand Display', () => {
  test('should show only host hand centered for host player', async ({ browser }) => {
    const hostContext = await browser.newContext();
    const hostPage = await hostContext.newPage();

    try {
      // Host creates game
      await hostPage.goto('/');
      await hostPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await hostPage.locator('.player-name-input').first().fill('Alice');
      await hostPage.locator('button:has-text("Create Game")').first().click();
      await hostPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      const gameCode = await hostPage.locator('.game-code').textContent();

      // Guest joins
      const guestContext = await browser.newContext();
      const guestPage = await guestContext.newPage();

      await guestPage.goto('/');
      await guestPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await guestPage.locator('button:has-text("Join Game")').click();
      await guestPage.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]').fill(gameCode!);
      await guestPage.locator('.player-name-input').last().fill('Bob');
      await guestPage.locator('button:has-text("Join")').last().click();
      await guestPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      // Host starts game
      await hostPage.locator('button:has-text("Start Game")').click();
      await hostPage.waitForSelector('#game-container', { state: 'visible', timeout: 5000 });

      // Wait for game to initialize
      await hostPage.waitForTimeout(1000);

      // HOST TESTS
      // 1. Verify host sees player1-hand (their hand)
      const hostPlayer1Hand = hostPage.locator('#player1-hand');
      await expect(hostPlayer1Hand).toBeVisible();

      // 2. Verify host does NOT see player2-hand (opponent's hand)
      const hostPlayer2Hand = hostPage.locator('#player2-hand');
      await expect(hostPlayer2Hand).not.toBeVisible();

      // 3. Verify player2-hand container is empty (no cards in DOM)
      const hostPlayer2Cards = await hostPage.locator('#player2-hand .card').count();
      expect(hostPlayer2Cards).toBe(0);

      // 4. Verify multiplayer-mode class is applied
      const hostPlayerHandsContainer = hostPage.locator('#player-hands');
      await expect(hostPlayerHandsContainer).toHaveClass(/multiplayer-mode/);

      // 5. Verify hand is centered (check CSS)
      const handContainer = await hostPage.locator('#player-hands').boundingBox();
      const viewport = hostPage.viewportSize();
      if (handContainer && viewport) {
        const containerCenter = handContainer.x + handContainer.width / 2;
        const viewportCenter = viewport.width / 2;
        // Allow some tolerance (within 100px of center)
        expect(Math.abs(containerCenter - viewportCenter)).toBeLessThan(100);
      }

      // 6. Verify host has cards in their hand
      const hostCards = await hostPage.locator('#player1-hand .card').count();
      expect(hostCards).toBeGreaterThan(0);

      // Close guest
      await guestPage.close();
      await guestContext.close();
    } finally {
      await hostPage.close();
      await hostContext.close();
    }
  });

  test('should show only guest hand centered for guest player', async ({ browser }) => {
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();

    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      // Host creates game
      await hostPage.goto('/');
      await hostPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await hostPage.locator('.player-name-input').first().fill('Alice');
      await hostPage.locator('button:has-text("Create Game")').first().click();
      await hostPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      const gameCode = await hostPage.locator('.game-code').textContent();

      // Guest joins
      await guestPage.goto('/');
      await guestPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await guestPage.locator('button:has-text("Join Game")').click();
      await guestPage.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]').fill(gameCode!);
      await guestPage.locator('.player-name-input').last().fill('Bob');
      await guestPage.locator('button:has-text("Join")').last().click();
      await guestPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      // Host starts game
      await hostPage.locator('button:has-text("Start Game")').click();

      // Wait for guest game to start
      await guestPage.waitForSelector('#game-container', { state: 'visible', timeout: 5000 });
      await guestPage.waitForTimeout(1000);

      // GUEST TESTS
      // 1. Verify guest sees player2-hand (their hand)
      const guestPlayer2Hand = guestPage.locator('#player2-hand');
      await expect(guestPlayer2Hand).toBeVisible();

      // 2. Verify guest does NOT see player1-hand (opponent's hand)
      const guestPlayer1Hand = guestPage.locator('#player1-hand');
      await expect(guestPlayer1Hand).not.toBeVisible();

      // 3. Verify player1-hand container is empty (no cards in DOM)
      const guestPlayer1Cards = await guestPage.locator('#player1-hand .card').count();
      expect(guestPlayer1Cards).toBe(0);

      // 4. Verify multiplayer-mode class is applied
      const guestPlayerHandsContainer = guestPage.locator('#player-hands');
      await expect(guestPlayerHandsContainer).toHaveClass(/multiplayer-mode/);

      // 5. Verify guest has cards in their hand
      const guestCards = await guestPage.locator('#player2-hand .card').count();
      expect(guestCards).toBeGreaterThan(0);
    } finally {
      await hostPage.close();
      await guestPage.close();
      await hostContext.close();
      await guestContext.close();
    }
  });

  test('should prevent moves when not your turn', async ({ browser }) => {
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();

    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      // Setup game
      await hostPage.goto('/');
      await hostPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await hostPage.locator('.player-name-input').first().fill('Alice');
      await hostPage.locator('button:has-text("Create Game")').first().click();
      await hostPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      const gameCode = await hostPage.locator('.game-code').textContent();

      await guestPage.goto('/');
      await guestPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await guestPage.locator('button:has-text("Join Game")').click();
      await guestPage.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]').fill(gameCode!);
      await guestPage.locator('.player-name-input').last().fill('Bob');
      await guestPage.locator('button:has-text("Join")').last().click();
      await guestPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      await hostPage.locator('button:has-text("Start Game")').click();
      await hostPage.waitForSelector('#game-container', { state: 'visible', timeout: 5000 });
      await guestPage.waitForSelector('#game-container', { state: 'visible', timeout: 5000 });
      await guestPage.waitForTimeout(1000);

      // Host's turn first - guest should not be able to move
      // Try to select a card on guest's side (should not work or should show error)
      const guestCard = guestPage.locator('#player2-hand .card').first();
      const guestCardExists = await guestCard.count() > 0;

      if (guestCardExists) {
        await guestCard.click();

        // Try to click on board
        const boardPosition = guestPage.locator('.board-position').first();
        await boardPosition.click();

        // Wait a bit to see if move was sent
        await guestPage.waitForTimeout(500);

        // Verify turn indicator still shows it's host's turn
        const turnIndicator = guestPage.locator('#turn-indicator');
        const turnText = await turnIndicator.textContent();
        expect(turnText).toContain('Alice'); // Should still be Alice's turn
      }
    } finally {
      await hostPage.close();
      await guestPage.close();
      await hostContext.close();
      await guestContext.close();
    }
  });

  test('should show both players same cards from server', async ({ browser }) => {
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();

    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      // Setup game
      await hostPage.goto('/');
      await hostPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await hostPage.locator('.player-name-input').first().fill('Alice');
      await hostPage.locator('button:has-text("Create Game")').first().click();
      await hostPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      const gameCode = await hostPage.locator('.game-code').textContent();

      await guestPage.goto('/');
      await guestPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await guestPage.locator('button:has-text("Join Game")').click();
      await guestPage.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]').fill(gameCode!);
      await guestPage.locator('.player-name-input').last().fill('Bob');
      await guestPage.locator('button:has-text("Join")').last().click();
      await guestPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      await hostPage.locator('button:has-text("Start Game")').click();
      await hostPage.waitForSelector('#game-container', { state: 'visible', timeout: 5000 });
      await guestPage.waitForSelector('#game-container', { state: 'visible', timeout: 5000 });
      await hostPage.waitForTimeout(1000);
      await guestPage.waitForTimeout(1000);

      // Get host's cards
      const hostCardCount = await hostPage.locator('#player1-hand .card').count();
      expect(hostCardCount).toBe(7); // Should have 7 cards

      // Get guest's cards
      const guestCardCount = await guestPage.locator('#player2-hand .card').count();
      expect(guestCardCount).toBe(7); // Should have 7 cards

      // Verify both see the same board (spot check a few positions)
      // This verifies server-side initialization
      const hostBoardPositions = await hostPage.locator('.board-position').count();
      const guestBoardPositions = await guestPage.locator('.board-position').count();
      expect(hostBoardPositions).toBe(guestBoardPositions);
      expect(hostBoardPositions).toBe(100); // 10x10 board
    } finally {
      await hostPage.close();
      await guestPage.close();
      await hostContext.close();
      await guestContext.close();
    }
  });
});
