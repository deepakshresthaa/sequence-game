/**
 * E2E Test: Join Game Flow (User Story 2)
 *
 * Tests the complete game joining flow including:
 * - Joining with valid game code
 * - Error handling for invalid codes
 * - Waiting room display for guest
 * - Opponent name visibility
 * - Session token storage
 *
 * Task: T042 [US2] Phase 4
 */

import { test, expect, Browser } from '@playwright/test';

test.describe('Join Game Flow (User Story 2)', () => {
  test('should join game with valid code and see waiting room', async ({ browser }) => {
    // Create two browser contexts (simulating two different players)
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();

    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      // Host creates a game
      await hostPage.goto('/');
      await hostPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await hostPage.locator('.player-name-input').first().fill('Alice');
      await hostPage.locator('button:has-text("Create Game")').first().click();
      await hostPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      // Get game code from host page
      const gameCodeElement = hostPage.locator('.game-code');
      const gameCode = await gameCodeElement.textContent();
      expect(gameCode).toBeTruthy();

      // Guest joins the game
      await guestPage.goto('/');
      await guestPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });

      // Click Join Game
      const joinButton = guestPage.locator('button:has-text("Join Game")');
      await joinButton.click();

      // Enter game code and player name
      const gameCodeInput = guestPage.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]');
      await gameCodeInput.fill(gameCode!);

      const playerNameInput = guestPage.locator('.player-name-input').last();
      await playerNameInput.fill('Bob');

      // Submit join
      const submitButton = guestPage.locator('button:has-text("Join")').last();
      await submitButton.click();

      // Wait for guest waiting room
      await guestPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      // Verify guest is in waiting room
      await expect(guestPage.locator('#waiting-room-container')).toBeVisible();

      // Verify guest sees their name
      await expect(guestPage.locator('.player-name')).toContainText('Bob');

      // Verify guest sees host name
      await expect(guestPage.locator('text=/Alice/i')).toBeVisible();

      // Verify guest has guest role
      await expect(guestPage.locator('.player-role:has-text("Guest"), text=/guest/i')).toBeVisible();

      // Verify host sees the guest joined
      await expect(hostPage.locator('text=/Bob/i')).toBeVisible({ timeout: 5000 });

      // Verify Start Game button appears for host
      await expect(hostPage.locator('button:has-text("Start Game")')).toBeVisible();
    } finally {
      await hostPage.close();
      await guestPage.close();
      await hostContext.close();
      await guestContext.close();
    }
  });

  test('should show error for invalid game code', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });

    // Click Join Game
    const joinButton = page.locator('button:has-text("Join Game")');
    await joinButton.click();

    // Enter invalid game code
    const gameCodeInput = page.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]');
    await gameCodeInput.fill('INVALID');

    const playerNameInput = page.locator('.player-name-input').last();
    await playerNameInput.fill('Charlie');

    // Submit join
    const submitButton = page.locator('button:has-text("Join")').last();
    await submitButton.click();

    // Wait for error message
    await page.waitForTimeout(1000);

    // Verify error is displayed (either in modal, alert, or error message element)
    const errorMessage = page.locator('.error-message, .alert, text=/not found/i, text=/invalid/i');
    const errorCount = await errorMessage.count();
    expect(errorCount).toBeGreaterThan(0);
  });

  test('should show error when trying to join full game', async ({ browser }) => {
    // Create three browser contexts
    const hostContext = await browser.newContext();
    const guest1Context = await browser.newContext();
    const guest2Context = await browser.newContext();

    const hostPage = await hostContext.newPage();
    const guest1Page = await guest1Context.newPage();
    const guest2Page = await guest2Context.newPage();

    try {
      // Host creates game
      await hostPage.goto('/');
      await hostPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await hostPage.locator('.player-name-input').first().fill('Host');
      await hostPage.locator('button:has-text("Create Game")').first().click();
      await hostPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      const gameCode = await hostPage.locator('.game-code').textContent();

      // First guest joins
      await guest1Page.goto('/');
      await guest1Page.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await guest1Page.locator('button:has-text("Join Game")').click();
      await guest1Page.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]').fill(gameCode!);
      await guest1Page.locator('.player-name-input').last().fill('Guest1');
      await guest1Page.locator('button:has-text("Join")').last().click();
      await guest1Page.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      // Second guest tries to join (should fail - game full)
      await guest2Page.goto('/');
      await guest2Page.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await guest2Page.locator('button:has-text("Join Game")').click();
      await guest2Page.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]').fill(gameCode!);
      await guest2Page.locator('.player-name-input').last().fill('Guest2');
      await guest2Page.locator('button:has-text("Join")').last().click();

      // Wait for error
      await guest2Page.waitForTimeout(1000);

      // Verify error message about game being full
      const errorMessage = guest2Page.locator('.error-message, .alert, text=/full/i, text=/2 players/i');
      const errorCount = await errorMessage.count();
      expect(errorCount).toBeGreaterThan(0);
    } finally {
      await hostPage.close();
      await guest1Page.close();
      await guest2Page.close();
      await hostContext.close();
      await guest1Context.close();
      await guest2Context.close();
    }
  });

  test('should store session token in localStorage after joining', async ({ browser }) => {
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();

    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      // Host creates game
      await hostPage.goto('/');
      await hostPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await hostPage.locator('.player-name-input').first().fill('HostPlayer');
      await hostPage.locator('button:has-text("Create Game")').first().click();
      await hostPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      const gameCode = await hostPage.locator('.game-code').textContent();

      // Guest joins
      await guestPage.goto('/');
      await guestPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await guestPage.locator('button:has-text("Join Game")').click();
      await guestPage.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]').fill(gameCode!);
      await guestPage.locator('.player-name-input').last().fill('GuestPlayer');
      await guestPage.locator('button:has-text("Join")').last().click();
      await guestPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      // Check guest's localStorage
      const sessionToken = await guestPage.evaluate(() => localStorage.getItem('session_token'));
      expect(sessionToken).toBeTruthy();
      expect(sessionToken).toHaveLength(36); // UUID format

      const storedGameCode = await guestPage.evaluate(() => localStorage.getItem('game_code'));
      expect(storedGameCode).toBe(gameCode);

      const playerName = await guestPage.evaluate(() => localStorage.getItem('player_name'));
      expect(playerName).toBe('GuestPlayer');
    } finally {
      await hostPage.close();
      await guestPage.close();
      await hostContext.close();
      await guestContext.close();
    }
  });

  test('should validate player name is required when joining', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });

    // Click Join Game
    await page.locator('button:has-text("Join Game")').click();

    // Enter game code but no player name
    const gameCodeInput = page.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]');
    await gameCodeInput.fill('ABC123');

    // Try to submit without player name
    const submitButton = page.locator('button:has-text("Join")').last();
    const isDisabled = await submitButton.isDisabled();

    if (!isDisabled) {
      await submitButton.click();
      await page.waitForTimeout(500);

      // Should not join - still on lobby or error shown
      const waitingRoom = page.locator('#waiting-room-container');
      const isVisible = await waitingRoom.isVisible().catch(() => false);
      expect(isVisible).toBe(false);
    }
  });

  test('should show both players in waiting room after join', async ({ browser }) => {
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();

    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      // Host creates game
      await hostPage.goto('/');
      await hostPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await hostPage.locator('.player-name-input').first().fill('PlayerOne');
      await hostPage.locator('button:has-text("Create Game")').first().click();
      await hostPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      const gameCode = await hostPage.locator('.game-code').textContent();

      // Guest joins
      await guestPage.goto('/');
      await guestPage.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
      await guestPage.locator('button:has-text("Join Game")').click();
      await guestPage.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]').fill(gameCode!);
      await guestPage.locator('.player-name-input').last().fill('PlayerTwo');
      await guestPage.locator('button:has-text("Join")').last().click();
      await guestPage.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

      // Verify both pages show both players
      await expect(hostPage.locator('text=/PlayerOne/i')).toBeVisible();
      await expect(hostPage.locator('text=/PlayerTwo/i')).toBeVisible();

      await expect(guestPage.locator('text=/PlayerOne/i')).toBeVisible();
      await expect(guestPage.locator('text=/PlayerTwo/i')).toBeVisible();
    } finally {
      await hostPage.close();
      await guestPage.close();
      await hostContext.close();
      await guestContext.close();
    }
  });

  test('should validate game code format (6 characters alphanumeric)', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });

    await page.locator('button:has-text("Join Game")').click();

    // Try short code
    const gameCodeInput = page.locator('.game-code-input, input[placeholder*="game code" i], input[placeholder*="code" i]');
    await gameCodeInput.fill('ABC');

    const playerNameInput = page.locator('.player-name-input').last();
    await playerNameInput.fill('TestPlayer');

    const submitButton = page.locator('button:has-text("Join")').last();
    await submitButton.click();

    // Should show error or not submit
    await page.waitForTimeout(1000);
    const errorOrStillOnLobby = await page.locator('.error-message, #lobby-container').first().isVisible();
    expect(errorOrStillOnLobby).toBe(true);
  });
});
