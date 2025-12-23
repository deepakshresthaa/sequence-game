# Quickstart Guide: Gameplay UX Improvements Testing

**Feature**: 003-gameplay-ux-fixes
**Branch**: `003-gameplay-ux-fixes`
**Date**: 2025-12-23

## Developer Testing Workflow

### Prerequisites

```bash
# Ensure you're on the feature branch
git checkout 003-gameplay-ux-fixes

# Install dependencies
npm install

# Run type checking
npm run typecheck
```

---

## 1. Unit Tests (TDD Phase)

### Run All Tests

```bash
# Watch mode (recommended during development)
npm test

# Single run with coverage
npm run test:run

# Coverage report
npm run test:coverage
```

### Test-First Implementation Order

**Step 1: Sequence Overlap Validation** (Critical - P1)

```bash
# Run only sequence detector tests
npm test -- SequenceDetector.test.ts

# Expected: New tests FAIL (TDD red phase)
# - should reject sequences sharing 2+ positions
# - should allow sequences sharing exactly 1 position
# - should validate pairwise overlaps for 3+ sequences
```

**Implementation checklist**:
- [ ] Tests written and failing
- [ ] `countSharedPositions()` function added
- [ ] `hasValidOverlap()` function added
- [ ] `hasWon()` updated with overlap validation
- [ ] All 15 existing tests still pass (regression check)
- [ ] New tests pass (TDD green phase)

**Step 2: Turn Indicator** (P1)

```bash
# Run turn indicator tests
npm test -- TurnIndicator.test.ts
```

**Implementation checklist**:
- [ ] Tests written for color assignment
- [ ] Tests written for state transitions (your turn / waiting)
- [ ] TurnIndicator.ts created
- [ ] Integration test with main.ts event flow
- [ ] All tests pass

**Step 3: Last Move Highlight** (P1)

```bash
# Run last move tests
npm test -- last-move-highlight.test.ts Board.test.ts
```

**Implementation checklist**:
- [ ] Board.lastMoveBy field tests written
- [ ] BoardRenderer highlight methods tested
- [ ] Integration test for highlight persistence
- [ ] Multiplayer sync test (both players see highlight)
- [ ] All tests pass

**Step 4: Jack Animations** (P2)

```bash
# Run animation tests
npm test -- jack-animations.test.ts
```

**Implementation checklist**:
- [ ] AnimationController tests written
- [ ] Two-Eyed vs One-Eyed animation distinction validated
- [ ] Animation duration tests
- [ ] All tests pass

---

## 2. Integration Tests

### Hot-Seat Mode Testing (Local)

```bash
# Start dev server
npm run dev

# Open http://localhost:5173
```

**Manual Test Scenarios**:

1. **Turn Indicator - Hot-Seat**:
   - [ ] Start game
   - [ ] Blue player's turn shows blue arrow + "YOUR TURN"
   - [ ] Arrow pulses (1.5s cycle)
   - [ ] Make move
   - [ ] Indicator immediately switches to green arrow
   - [ ] Text updates to "YOUR TURN" (still visible to both players)

2. **Last Move Highlight**:
   - [ ] Player 1 places chip at position (3, 4)
   - [ ] Position glows with blue color
   - [ ] Glow pulses or fades (depending on chosen animation)
   - [ ] Player 2 places chip at position (5, 6)
   - [ ] Previous highlight at (3, 4) cleared
   - [ ] New highlight at (5, 6) with green color

3. **Jack Animations - Two-Eyed (Wild)**:
   - [ ] Select Two-Eyed Jack from hand
   - [ ] Click any valid empty position
   - [ ] Flash animation plays (1s, brightness increase)
   - [ ] Chip appears after animation
   - [ ] Animation is noticeable but not disruptive

4. **Jack Animations - One-Eyed (Removal)**:
   - [ ] Select One-Eyed Jack from hand
   - [ ] Click opponent's chip
   - [ ] Spin animation plays (800ms, rotate + fade)
   - [ ] Chip disappears after animation
   - [ ] Animation clearly different from wild placement

5. **Sequence Overlap Validation**:
   - [ ] Create first sequence (5 chips horizontal)
   - [ ] Sequence highlighted with gold glow
   - [ ] Create second sequence sharing exactly 1 position
   - [ ] Both sequences highlighted
   - [ ] Winner modal appears (2 valid sequences)

6. **Sequence Overlap - Invalid (2+ shared)**:
   - [ ] Create first sequence: row 3, col 2-6
   - [ ] Attempt second sequence: row 2-6, col 4 (shares 2 positions: (3,4) and (4,4))
   - [ ] Expected: Only 1 sequence counted, no winner yet
   - [ ] Verify visual feedback shows 1 sequence only

---

### Multiplayer Mode Testing (Network)

```bash
# Terminal 1: Start backend server
cd server
npm start

# Terminal 2: Start frontend dev server
npm run dev

# Open two browser tabs/windows
# Tab 1: http://localhost:5173 (Player 1 - Blue)
# Tab 2: http://localhost:5173 (Player 2 - Green)
```

**Manual Test Scenarios**:

1. **Turn Indicator - Multiplayer**:
   - [ ] Player 1 (Blue) starts game
   - [ ] Player 1 sees: Blue arrow + "YOUR TURN"
   - [ ] Player 2 sees: "Waiting for blue player..." (no arrow pulse)
   - [ ] Player 1 makes move
   - [ ] Player 1 indicator switches to waiting state
   - [ ] Player 2 indicator switches to green arrow + "YOUR TURN"
   - [ ] Indicators update within < 300ms (network latency)

2. **Last Move Highlight - Multiplayer Sync**:
   - [ ] Player 1 places chip at (2, 3)
   - [ ] Player 1 sees blue highlight at (2, 3)
   - [ ] Player 2 sees blue highlight at (2, 3) (same position)
   - [ ] Player 2 places chip at (4, 5)
   - [ ] Both players see green highlight at (4, 5)
   - [ ] Both players confirm (2, 3) highlight cleared

3. **Jack Animations - Multiplayer Sync**:
   - [ ] Player 1 plays Two-Eyed Jack
   - [ ] Player 1 sees wild flash animation
   - [ ] Player 2 receives move_made event
   - [ ] Player 2 sees wild flash animation (replay)
   - [ ] Animations appear synchronized (within network latency)

4. **Sequence Overlap - Multiplayer Win Detection**:
   - [ ] Player 1 creates 2 valid sequences (1 shared position)
   - [ ] Server validates win condition
   - [ ] Both players see winner modal
   - [ ] Game state frozen (no more moves allowed)

---

## 3. End-to-End Tests (Playwright)

### Run E2E Tests

```bash
# Install Playwright browsers (first time only)
npx playwright install

# Run E2E tests
npm run test:e2e

# Run specific test file
npm run test:e2e -- gameplay-ux.spec.ts

# Run in headed mode (see browser)
npm run test:e2e -- --headed

# Run in debug mode (step through)
npm run test:e2e -- --debug
```

### E2E Test Scenarios (Automated)

**`tests/e2e/gameplay-ux.spec.ts`**:

```typescript
test('turn indicator shows colored arrow for current player', async ({ page }) => {
  // Start game as blue player
  await page.goto('http://localhost:5173');
  await page.click('#create-game-btn');

  // Verify blue arrow visible
  const turnIndicator = page.locator('#turn-indicator');
  await expect(turnIndicator).toHaveClass(/your-turn-blue/);
  await expect(turnIndicator).toContainText('YOUR TURN');

  // Make move (place chip)
  await page.click('.card-button[data-card-id="2H"]');
  await page.click('.board-position[data-row="0"][data-col="1"]');

  // Verify arrow switches to green
  await expect(turnIndicator).toHaveClass(/your-turn-green/);
});

test('last move is highlighted with player color', async ({ page }) => {
  // ... setup game ...

  // Place chip
  await page.click('.card-button[data-card-id="2H"]');
  await page.click('.board-position[data-row="3"][data-col="4"]');

  // Verify highlight
  const lastMovePosition = page.locator('.board-position[data-row="3"][data-col="4"]');
  await expect(lastMovePosition).toHaveClass(/last-move/);
  await expect(lastMovePosition).toHaveClass(/last-move-blue/);
});

test('jack animation plays on special card use', async ({ page }) => {
  // ... setup game with Jack cards ...

  // Play Two-Eyed Jack
  await page.click('.card-button[data-card-id="JH"]'); // Two-Eyed Jack
  await page.click('.board-position[data-row="2"][data-col="2"]');

  // Wait for animation class to appear
  const position = page.locator('.board-position[data-row="2"][data-col="2"]');
  await expect(position).toHaveClass(/jack-wild/, { timeout: 500 });

  // Wait for animation to complete
  await page.waitForTimeout(1000);

  // Animation class should be removed
  await expect(position).not.toHaveClass(/jack-wild/);
});
```

### Visual Regression Testing

```bash
# Generate baseline screenshots (first run)
npm run test:e2e -- --update-snapshots

# Compare against baseline (subsequent runs)
npm run test:e2e
```

**Visual regression tests**:
- Turn indicator in "YOUR TURN" state (blue and green)
- Turn indicator in "waiting" state
- Last move highlight (blue and green)
- Board with sequence highlights
- Winner modal

---

## 4. Accessibility Testing

### Reduced Motion Testing

**Browser DevTools**:
1. Open DevTools → Command Palette (Cmd+Shift+P / Ctrl+Shift+P)
2. Type "Emulate CSS prefers-reduced-motion"
3. Select "prefers-reduced-motion: reduce"

**Manual checks**:
- [ ] Turn indicator pulse animation disabled
- [ ] Static glow appears instead of pulse
- [ ] Last move highlight shows static border (no pulse)
- [ ] Jack animations reduced to 300ms (faster, less dramatic)
- [ ] Sequence glow disabled, static highlight remains

### Keyboard Navigation

```bash
# Start dev server
npm run dev
```

**Manual checks**:
- [ ] Tab through board positions
- [ ] Arrow keys move focus between positions
- [ ] Enter/Space selects highlighted position
- [ ] Turn indicator updates are announced (screen reader)
- [ ] Focus visible on all interactive elements

### Screen Reader Testing

**macOS VoiceOver**:
```bash
# Enable VoiceOver
Cmd + F5
```

**Manual checks**:
- [ ] Turn changes announced: "Blue player's turn" / "Green player's turn"
- [ ] Last move position announced: "Opponent placed chip at row 3, column 4"
- [ ] Sequence completion announced: "Blue player has 1 sequence"
- [ ] Winner announced: "Blue player wins!"

---

## 5. Performance Testing

### Animation Performance

**Browser DevTools → Performance**:

1. Record while playing game
2. Analyze frame rate during animations
3. Target: 60 FPS sustained

**Checks**:
- [ ] Turn indicator pulse doesn't drop frames
- [ ] Last move highlight doesn't cause jank
- [ ] Jack animations maintain 60 FPS
- [ ] Multiple simultaneous animations handled gracefully

### Memory Profiling

**Browser DevTools → Memory**:

1. Take heap snapshot before game start
2. Play game for 20 moves
3. Take heap snapshot after
4. Compare memory usage

**Checks**:
- [ ] No memory leaks from animation event listeners
- [ ] DOM nodes cleaned up after animations
- [ ] Memory usage < 150MB (constitution requirement)

---

## 6. Cross-Browser Testing

### Supported Browsers (Constitution: Latest 2 versions)

- [ ] **Chrome** (latest 2 versions)
  - Turn indicator animations
  - Last move highlights
  - Jack animations
  - All tests pass

- [ ] **Firefox** (latest 2 versions)
  - Turn indicator animations
  - Last move highlights
  - Jack animations
  - All tests pass

- [ ] **Safari** (latest 2 versions)
  - Turn indicator animations
  - Last move highlights
  - Jack animations
  - All tests pass

- [ ] **Edge** (latest 2 versions)
  - Turn indicator animations
  - Last move highlights
  - Jack animations
  - All tests pass

---

## 7. Test Completion Checklist

### Unit Tests

- [ ] All existing tests pass (no regressions)
- [ ] Sequence overlap validation tests pass
- [ ] Turn indicator tests pass
- [ ] Last move highlight tests pass
- [ ] Jack animation tests pass
- [ ] Code coverage ≥ 90% for new code

### Integration Tests

- [ ] Hot-seat mode tested manually
- [ ] Multiplayer mode tested manually
- [ ] All user scenarios from spec validated

### E2E Tests

- [ ] Playwright tests written for all 4 user stories
- [ ] Visual regression tests pass
- [ ] All automated E2E tests pass

### Accessibility

- [ ] `prefers-reduced-motion` tested
- [ ] Keyboard navigation tested
- [ ] Screen reader tested
- [ ] WCAG 2.1 AA compliance validated

### Performance

- [ ] Animation performance 60 FPS
- [ ] Memory usage < 150MB
- [ ] Network latency < 300ms (multiplayer)

### Cross-Browser

- [ ] Chrome tested
- [ ] Firefox tested
- [ ] Safari tested
- [ ] Edge tested

---

## 8. Known Issues / Edge Cases

### Edge Case: Rapid Turn Changes

**Scenario**: Player makes move immediately after receiving turn

**Expected**: Turn indicator updates without animation glitches

**Test**:
```bash
# Simulate rapid moves in E2E test
await page.click(position1);
await page.click(card2);
await page.click(position2, { delay: 0 }); // No delay
```

---

### Edge Case: Network Latency Spikes

**Scenario**: Last move highlight delayed by > 300ms network lag

**Expected**: Highlight still appears, just delayed (graceful degradation)

**Test**: Use Chrome DevTools → Network → Slow 3G throttling

---

### Edge Case: Three Sequences (Overlap Validation)

**Scenario**: Player creates 3 sequences, need to validate all pairs

**Expected**: Check (seq1, seq2), (seq1, seq3), (seq2, seq3) all have ≤1 shared position

**Test**: Unit test in SequenceDetector.test.ts

---

## 9. Debugging Tips

### Turn Indicator Not Updating

```javascript
// Add debug logging to main.ts
function updateTurnIndicator() {
  console.log('[DEBUG] updateTurnIndicator called:', {
    currentTurn,
    currentPlayerColor: currentPlayers[currentTurn].color,
    isMultiplayer: isMultiplayerMode,
  });

  turnIndicator.update(currentTurn, isYourTurn);
}
```

### Animation Not Playing

```javascript
// Check if element exists
const element = document.querySelector('.board-position[data-row="3"][data-col="4"]');
console.log('[DEBUG] Animation element:', element);
console.log('[DEBUG] Element classes:', element?.className);

// Check if CSS animation defined
const styles = getComputedStyle(element);
console.log('[DEBUG] Animation:', styles.animation);
```

### Sequence Overlap Validation

```javascript
// Add logging to hasWon()
export function hasWon(sequences: Sequence[], player: ChipColor): boolean {
  const playerSeqs = sequences.filter(seq => seq.player === player);

  console.log(`[DEBUG] Checking win for ${player}:`, {
    totalSequences: playerSeqs.length,
    sequences: playerSeqs.map(s => s.positions),
  });

  for (let i = 0; i < playerSeqs.length; i++) {
    for (let j = i + 1; j < playerSeqs.length; j++) {
      const sharedCount = countSharedPositions(playerSeqs[i], playerSeqs[j]);
      console.log(`[DEBUG] Overlap check (${i}, ${j}):`, sharedCount);

      if (sharedCount > 1) {
        console.log('[DEBUG] Invalid overlap detected, no win');
        return false;
      }
    }
  }

  return true;
}
```

---

## 10. Contact / Support

**Feature Issues**: Report to GitHub issues with label `003-gameplay-ux-fixes`

**Testing Questions**: Review plan.md, data-model.md, and research.md for technical details

**Spec Changes**: Update spec.md and re-run `/speckit.clarify` to validate

---

**Status**: Quickstart guide complete
**Ready for**: Development and testing
