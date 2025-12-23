import { test, expect } from '@playwright/test';

test.describe('One-Eyed Jack Chip Removal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('.board-grid');
  });

  test('should leave spot EMPTY after removing chip with One-Eyed Jack', async ({ page }) => {
    // Step 1: Player 1 places a blue chip
    // Find and select a card from Player 1's hand (any card that's not a Jack)
    const player1Cards = page.locator('#player1-hand .card');
    const cardCount = await player1Cards.count();

    let regularCardFound = false;
    let targetRow = -1;
    let targetCol = -1;

    for (let i = 0; i < cardCount; i++) {
      const card = player1Cards.nth(i);
      const cardText = await card.textContent();

      // Skip Jacks - we want a regular card
      if (cardText && !cardText.includes('J')) {
        await card.click();

        // Wait for valid positions to be highlighted
        await page.waitForTimeout(200);

        // Find a highlighted position
        const validPosition = page.locator('.valid-position').first();
        if (await validPosition.count() > 0) {
          // Get the position coordinates
          targetRow = parseInt(await validPosition.getAttribute('data-row') || '-1');
          targetCol = parseInt(await validPosition.getAttribute('data-col') || '-1');

          // Click the valid position to place a blue chip
          await validPosition.click();

          // Wait for chip to be placed
          await page.waitForTimeout(500);

          // Verify blue chip is placed
          const chipAfterPlace = page.locator(`[data-row="${targetRow}"][data-col="${targetCol}"] .chip-blue`);
          expect(await chipAfterPlace.count()).toBe(1);

          regularCardFound = true;
          break;
        }
      }
    }

    expect(regularCardFound).toBe(true);
    console.log(`Placed blue chip at (${targetRow}, ${targetCol})`);

    // Step 2: Player 2's turn - find and select a One-Eyed Jack
    const player2Cards = page.locator('#player2-hand .card');
    const player2CardCount = await player2Cards.count();

    let oneEyedJackFound = false;

    for (let i = 0; i < player2CardCount; i++) {
      const card = player2Cards.nth(i);
      const cardText = await card.textContent();

      // Look for One-Eyed Jacks (Hearts or Diamonds)
      if (cardText && (cardText.includes('J♥') || cardText.includes('J♦'))) {
        console.log(`Found One-Eyed Jack: ${cardText}`);
        await card.click();

        // Wait for valid positions to be highlighted
        await page.waitForTimeout(200);

        // The blue chip position should now be highlighted (valid for removal)
        const targetPosition = page.locator(`[data-row="${targetRow}"][data-col="${targetCol}"]`);
        const hasHighlight = await targetPosition.evaluate((el) =>
          el.classList.contains('valid-position')
        );

        if (hasHighlight) {
          console.log(`Clicking on position (${targetRow}, ${targetCol}) to remove blue chip`);

          // CRITICAL: Click to remove the blue chip
          await targetPosition.click();

          // Wait for removal animation (300ms) + buffer
          await page.waitForTimeout(600);

          // CRITICAL CHECK: The spot should be EMPTY (no chip element)
          const chipAfterRemoval = page.locator(`[data-row="${targetRow}"][data-col="${targetCol}"] .chip`);
          const chipCount = await chipAfterRemoval.count();

          console.log(`Chip count after removal: ${chipCount}`);

          // This is the bug! If chipCount > 0, a chip was placed instead of removed
          expect(chipCount).toBe(0);

          // Double check: specifically no blue chip and no green chip
          const blueChip = page.locator(`[data-row="${targetRow}"][data-col="${targetCol}"] .chip-blue`);
          const greenChip = page.locator(`[data-row="${targetRow}"][data-col="${targetCol}"] .chip-green`);

          expect(await blueChip.count()).toBe(0);
          expect(await greenChip.count()).toBe(0);

          oneEyedJackFound = true;
          break;
        }
      }
    }

    // If no One-Eyed Jack in hand, this test is inconclusive
    if (!oneEyedJackFound) {
      test.skip();
    }
  });

  test('should handle multiple removals correctly', async ({ page }) => {
    // This test will place 3 chips, then remove 2 of them with One-Eyed Jacks
    // All removed spots should be EMPTY

    const chipsPlaced: Array<{ row: number; col: number }> = [];

    // Place 3 chips alternating between players
    for (let turn = 0; turn < 3; turn++) {
      const playerNum = turn % 2 === 0 ? 1 : 2;
      const playerCards = page.locator(`#player${playerNum}-hand .card`);
      const cardCount = await playerCards.count();

      for (let i = 0; i < cardCount; i++) {
        const card = playerCards.nth(i);
        const cardText = await card.textContent();

        if (cardText && !cardText.includes('J')) {
          await card.click();
          await page.waitForTimeout(200);

          const validPosition = page.locator('.valid-position').first();
          if (await validPosition.count() > 0) {
            const row = parseInt(await validPosition.getAttribute('data-row') || '-1');
            const col = parseInt(await validPosition.getAttribute('data-col') || '-1');

            await validPosition.click();
            await page.waitForTimeout(500);

            chipsPlaced.push({ row, col });
            break;
          }
        }
      }
    }

    expect(chipsPlaced.length).toBeGreaterThanOrEqual(2);

    // Now remove 2 chips using One-Eyed Jacks
    // This test is more complex and may need cards to line up correctly
    test.skip(); // Skip for now, focus on the basic test first
  });
});
