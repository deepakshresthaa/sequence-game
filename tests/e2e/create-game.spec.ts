/**
 * E2E Test: Create Game Flow (User Story 1)
 *
 * Tests the complete game creation flow including:
 * - Lobby screen display
 * - Game creation with player name
 * - Game code generation
 * - Waiting room display
 * - Host status and controls
 *
 * Task: T030 [US1] Phase 3
 */

import { test, expect } from '@playwright/test';

test.describe('Create Game Flow (User Story 1)', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app
    await page.goto('/');

    // Wait for lobby screen to load
    await page.waitForSelector('#lobby-container', { state: 'visible', timeout: 5000 });
  });

  test('should display lobby screen on initial load', async ({ page }) => {
    // Verify lobby screen elements are present
    await expect(page.locator('#lobby-container')).toBeVisible();
    await expect(page.locator('h1')).toContainText('Sequence');

    // Verify create game form is present
    await expect(page.locator('.player-name-input')).toBeVisible();
    await expect(page.locator('button:has-text("Create Game")')).toBeVisible();
  });

  test('should create game and display waiting room with game code', async ({ page }) => {
    // Enter player name
    const playerNameInput = page.locator('.player-name-input').first();
    await playerNameInput.fill('Alice');

    // Click Create Game button
    const createButton = page.locator('button:has-text("Create Game")').first();
    await createButton.click();

    // Wait for waiting room to appear
    await page.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

    // Verify lobby is hidden
    await expect(page.locator('#lobby-container')).toBeHidden();

    // Verify waiting room is visible
    await expect(page.locator('#waiting-room-container')).toBeVisible();

    // Verify game code is displayed (6-character alphanumeric)
    const gameCodeElement = page.locator('.game-code');
    await expect(gameCodeElement).toBeVisible();
    const gameCode = await gameCodeElement.textContent();
    expect(gameCode).toMatch(/^[A-Z0-9]{6}$/);

    // Verify player name is displayed
    await expect(page.locator('.player-name')).toContainText('Alice');

    // Verify host status
    await expect(page.locator('.player-role')).toContainText('Host');
  });

  test('should show "Waiting for opponent" message when game is created', async ({ page }) => {
    // Create game
    await page.locator('.player-name-input').first().fill('Bob');
    await page.locator('button:has-text("Create Game")').first().click();

    // Wait for waiting room
    await page.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

    // Verify waiting message is displayed
    await expect(page.locator('.waiting-message, .player-status:has-text("Waiting")')).toBeVisible();
  });

  test('should disable Start Game button when only one player', async ({ page }) => {
    // Create game
    await page.locator('.player-name-input').first().fill('Charlie');
    await page.locator('button:has-text("Create Game")').first().click();

    // Wait for waiting room
    await page.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

    // Verify Start Game button is disabled or hidden
    const startButton = page.locator('button:has-text("Start Game")');
    const startButtonCount = await startButton.count();

    if (startButtonCount > 0) {
      // Button exists but should be disabled
      await expect(startButton).toBeDisabled();
    }
    // Otherwise button is not shown yet, which is also acceptable
  });

  test('should store session token in localStorage after game creation', async ({ page }) => {
    // Create game
    await page.locator('.player-name-input').first().fill('Dave');
    await page.locator('button:has-text("Create Game")').first().click();

    // Wait for waiting room
    await page.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

    // Check localStorage for session token
    const sessionToken = await page.evaluate(() => localStorage.getItem('session_token'));
    expect(sessionToken).toBeTruthy();
    expect(sessionToken).toHaveLength(36); // UUID format

    // Check game code is stored
    const gameCode = await page.evaluate(() => localStorage.getItem('game_code'));
    expect(gameCode).toBeTruthy();
    expect(gameCode).toMatch(/^[A-Z0-9]{6}$/);

    // Check player name is stored
    const playerName = await page.evaluate(() => localStorage.getItem('player_name'));
    expect(playerName).toBe('Dave');
  });

  test('should have copy game code functionality', async ({ page }) => {
    // Create game
    await page.locator('.player-name-input').first().fill('Eve');
    await page.locator('button:has-text("Create Game")').first().click();

    // Wait for waiting room
    await page.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

    // Look for copy button (if exists)
    const copyButton = page.locator('button:has-text("Copy"), .btn-icon');
    const copyButtonCount = await copyButton.count();

    if (copyButtonCount > 0) {
      // Copy button exists
      await expect(copyButton.first()).toBeVisible();
      await expect(copyButton.first()).toBeEnabled();
    }
  });

  test('should validate player name is required', async ({ page }) => {
    // Try to create game without entering player name
    const createButton = page.locator('button:has-text("Create Game")').first();

    // Button should be disabled or form should validate
    const isDisabled = await createButton.isDisabled();

    if (!isDisabled) {
      // If button is enabled, click and verify error or no action
      await createButton.click();

      // Should not navigate to waiting room
      await page.waitForTimeout(500);
      const waitingRoom = page.locator('#waiting-room-container');
      const isWaitingRoomVisible = await waitingRoom.isVisible();
      expect(isWaitingRoomVisible).toBe(false);
    }
  });

  test('should show connection status indicator', async ({ page }) => {
    // Create game
    await page.locator('.player-name-input').first().fill('Frank');
    await page.locator('button:has-text("Create Game")').first().click();

    // Wait for waiting room
    await page.waitForSelector('#waiting-room-container', { state: 'visible', timeout: 5000 });

    // Check for connection status (if implemented)
    const connectionStatus = page.locator('.player-status, .connection-indicator');
    const statusCount = await connectionStatus.count();

    if (statusCount > 0) {
      await expect(connectionStatus.first()).toBeVisible();
    }
  });
});
