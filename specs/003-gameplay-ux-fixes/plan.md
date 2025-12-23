# Implementation Plan: Gameplay UX Improvements & Rule Fixes

**Branch**: `003-gameplay-ux-fixes` | **Date**: 2025-12-23 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/Users/deepak/sequence-game/specs/003-gameplay-ux-fixes/spec.md`

## Summary

Enhance gameplay experience by adding visual feedback for turns, last moves, and special card actions, while fixing critical sequence detection rule violations. Players will see colored turn arrows, highlighted opponent moves, Jack card animations, and corrected sequence overlap/free-space handling. This improves clarity, reduces confusion, and ensures rule compliance in multiplayer games.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (transpiled to ES2020+ via Vite/esbuild)
**Primary Dependencies**: Vite 6.4.1 (dev server + bundler), jsdom 25.0.1 (test DOM)
**Storage**: In-memory game state (global variables in main.ts, migrating to GameState module pattern)
**Testing**: Vitest 3.2.4 (unit/integration), Playwright 1.57.0 (E2E), @vitest/coverage-v8 3.2.4
**Target Platform**: Web browsers (Chrome/Firefox/Safari/Edge, latest 2 versions), desktop + tablet (768px+)
**Project Type**: Web application (frontend-only modifications, multiplayer WebSocket backend unchanged)
**Performance Goals**: <100ms move response (local), 60 FPS animations, <150MB memory per session
**Constraints**: <300ms network latency (local), no framework dependencies (vanilla TS + DOM), maintain accessibility (ARIA, keyboard, touch)
**Scale/Scope**: Single-page game (10x10 board, 7-card hands, 2 players), 8 existing CSS animations, ~3000 LOC frontend

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. User-First Design ✅ PASS
- **Turn indicator enhancement**: Directly addresses player confusion about game state
- **Last move visualization**: Solves "where did they play?" problem for distracted players
- **Jack animations**: Clarifies special card rules for new players
- **Sequence rule fixes**: Ensures fair gameplay matching physical board game rules

**Evidence**: All 4 user stories prioritized by impact on player experience (3 P1, 1 P2). Success criteria measure confusion reduction and rule correctness.

### II. Multiplayer-First Architecture ✅ PASS
- **Turn synchronization**: Enhanced indicator must work for both local hot-seat and network modes
- **Last move broadcast**: Relies on existing WebSocket `move_made` event (server already validates/broadcasts)
- **Animation sync**: Both players see Jack animations via server-confirmed move events
- **Sequence validation**: Server-side detection already in place (GameEndHandler validates winner)

**Evidence**: All UI changes layer on existing multiplayer infrastructure without requiring protocol changes. Turn indicator already updates via `currentTurn` state synced across clients.

### III. Test-Driven Development (NON-NEGOTIABLE) ⚠️ REVIEW REQUIRED
- **Existing coverage**: SequenceDetector.test.ts has 15 tests, but missing edge cases for free spaces and overlap rules
- **New tests needed BEFORE implementation**:
  - Turn indicator color/state changes
  - Last move highlight persistence and clearing
  - Jack animation triggering logic
  - Sequence detection with free spaces (negative test)
  - Sequence overlap validation (max 1 shared position)

**Action**: Phase 0 research must identify test gaps and define test cases before any code changes.

### IV. Browser-Based Simplicity ✅ PASS
- **No new dependencies**: All UX improvements use existing CSS animations and DOM manipulation
- **Pure CSS/TypeScript**: Colored arrows, highlights, and animations via class names and keyframes
- **No framework required**: Works with vanilla TS + DOM approach (BoardRenderer, CardHandRenderer patterns)

**Evidence**: Existing codebase has 8 CSS animations and robust DOM rendering. No need for Three.js, GSAP, or UI frameworks.

### V. Incremental Delivery ✅ PASS
- **Phase 3 timing**: This feature fits current development phase (Enhanced UI, animations)
- **Independent deliverables**:
  - P1: Turn indicator (standalone, immediate value)
  - P1: Last move highlight (standalone, requires move_made event already present)
  - P2: Jack animations (cosmetic, non-blocking)
  - P1: Sequence fixes (critical, testable independently)

**Evidence**: Each user story can be implemented, tested, and merged independently. No half-implemented features.

### Constitution Compliance Summary

| Principle | Status | Notes |
|-----------|--------|-------|
| User-First Design | ✅ PASS | All requirements driven by player pain points |
| Multiplayer-First | ✅ PASS | Works with existing sync infrastructure |
| Test-Driven Development | ⚠️ REVIEW | Must write tests FIRST (see Phase 0) |
| Browser-Based Simplicity | ✅ PASS | Zero new dependencies |
| Incremental Delivery | ✅ PASS | 4 independent, testable stories |

**GATE DECISION**: ✅ PROCEED with mandatory test-first requirement for sequence detection fixes.

## Project Structure

### Documentation (this feature)

```text
specs/003-gameplay-ux-fixes/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (test strategy + animation patterns)
├── data-model.md        # Phase 1 output (UI state extensions)
├── quickstart.md        # Phase 1 output (testing guide for UX changes)
├── contracts/           # Phase 1 output (N/A - no API changes)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created yet)
```

### Source Code (repository root)

```text
src/
├── game/
│   ├── Board.ts                    # [MODIFY] Add lastMovePosition to BoardPosition
│   ├── SequenceDetector.ts         # [MODIFY] Fix free space & overlap rules
│   └── GameState.ts                # [MODIFY] Add turn indicator state
├── ui/
│   ├── BoardRenderer.ts            # [MODIFY] Add last move highlight rendering
│   ├── CardHandRenderer.ts         # [NO CHANGE] Existing card rendering
│   ├── TurnIndicator.ts            # [NEW] Encapsulate turn indicator logic
│   └── AnimationController.ts      # [NEW] Handle Jack card animations
├── main.ts                          # [MODIFY] Wire new UI components, update event handlers
└── styles.css                       # [MODIFY] Add colored arrow, highlight, animation styles

tests/
├── unit/
│   ├── SequenceDetector.test.ts    # [MODIFY] Add free space & overlap tests
│   ├── Board.test.ts               # [MODIFY] Add lastMovePosition tests
│   └── TurnIndicator.test.ts       # [NEW] Test color/state logic
├── integration/
│   ├── turn-indicator.test.ts      # [NEW] End-to-end turn flow
│   ├── last-move-highlight.test.ts # [NEW] Move highlight persistence
│   └── jack-animations.test.ts     # [NEW] Animation triggering
└── e2e/
    └── gameplay-ux.spec.ts          # [NEW] Playwright visual regression tests

server/
└── [NO CHANGES]                     # All fixes are frontend-only
```

**Structure Decision**: Single web project with frontend-only modifications. All game logic changes isolated to `src/game/`, UI changes to `src/ui/` and `src/styles.css`. Server-side sequence validation unchanged (already correct in GameEndHandler).

## Complexity Tracking

> **No violations detected** - all requirements met within existing architecture and constitution principles.

## Phase 0: Research & Test Strategy

### Research Tasks

1. **Sequence Detection Rule Verification**
   - **Unknown**: Official Sequence rules for free space counting and sequence overlap
   - **Research Goal**: Confirm that free spaces DO NOT count toward sequences and sequences can share at most 1 position
   - **Method**: Review official Hasbro Sequence rules, board game forums, rule PDFs
   - **Output**: Documented rule definitions for test cases

2. **CSS Animation Best Practices for Game UI**
   - **Unknown**: Optimal animation duration and easing for turn indicators and move highlights
   - **Research Goal**: Find UX patterns for attention-grabbing vs subtle animations in turn-based games
   - **Method**: Review CSS animation guides, game UX case studies, accessibility guidelines
   - **Output**: Animation timing recommendations (pulse frequency, fade durations, color transitions)

3. **Accessibility for Color-Coded Indicators**
   - **Unknown**: WCAG compliance for blue/green arrows and color-based turn indicators
   - **Research Goal**: Ensure turn indicator meets contrast ratios and doesn't rely solely on color
   - **Method**: Review WCAG 2.1 AA guidelines, test with contrast checkers, verify text labels present
   - **Output**: Accessibility checklist for turn indicator implementation

4. **Test Coverage Gaps in Sequence Detection**
   - **Unknown**: Which edge cases are missing from SequenceDetector.test.ts
   - **Research Goal**: Identify untested scenarios for free spaces and overlapping sequences
   - **Method**: Review existing 15 tests, map to FR-014 through FR-019, identify gaps
   - **Output**: List of new test cases to write before implementation

### Test Strategy (TDD Mandate)

**Test-First Implementation Order**:

1. **Sequence Detection Fixes** (P1, HIGH RISK):
   - ✅ Write failing tests for FR-014 (free spaces must NOT count)
   - ✅ Write failing tests for FR-016/FR-017 (overlap rules)
   - ✅ Update SequenceDetector.ts to pass tests
   - ✅ Verify all existing tests still pass (regression check)

2. **Turn Indicator** (P1, LOW RISK):
   - ✅ Write tests for TurnIndicator class (color assignment, state transitions)
   - ✅ Write integration test for turn changes updating indicator
   - ✅ Implement TurnIndicator component
   - ✅ Wire to main.ts and verify visual output

3. **Last Move Highlight** (P1, MEDIUM RISK):
   - ✅ Write tests for Board.lastMovePosition tracking
   - ✅ Write tests for BoardRenderer.highlightLastMove()
   - ✅ Write integration test for highlight persistence and clearing
   - ✅ Implement feature
   - ✅ Verify multiplayer sync (both players see highlight)

4. **Jack Animations** (P2, LOW RISK):
   - ✅ Write tests for AnimationController triggering logic
   - ✅ Write integration test for Two-Eyed vs One-Eyed animations
   - ✅ Implement CSS animations and JS controllers
   - ✅ Visual QA (animations visible and distinct)

**Test Environment**:
- Unit: Vitest + jsdom (DOM mocking for UI components)
- Integration: Vitest (full DOM rendering, event simulation)
- E2E: Playwright (visual regression, multiplayer scenarios)

**Coverage Goals**:
- Sequence detection: 100% branch coverage for new overlap logic
- Turn indicator: 100% statement coverage
- Last move highlight: 100% integration test coverage
- Jack animations: Visual regression tests only (CSS animations)

## Phase 1: Design & Contracts

### Data Model Extensions

**Board.ts**:
```typescript
interface BoardPosition {
  row: number;
  col: number;
  cardId: string | null;
  chip: ChipColor | null;
  isCorner: boolean;
  isPartOfSequence: boolean;
  lastMoveBy: ChipColor | null;  // NEW: Track last move for highlighting
}
```

**GameState.ts** (optional refactor):
```typescript
interface TurnState {
  currentPlayer: 0 | 1;
  currentPlayerColor: 'blue' | 'green';
  isLocalPlayer: boolean;  // For multiplayer mode
}
```

**SequenceDetector.ts** (logic fix):
```typescript
// BEFORE (buggy):
if (position.isCorner || position.chip === player) { count++; }

// AFTER (correct):
if (position.chip === player) { count++; }
// Corners do NOT count toward sequences (FR-014)

// NEW: Overlap detection
function hasValidOverlap(seq1: Sequence, seq2: Sequence): boolean {
  const sharedPositions = countSharedPositions(seq1, seq2);
  return sharedPositions <= 1;  // FR-016/FR-017
}
```

### UI Component Design

**TurnIndicator.ts** (new component):
```typescript
class TurnIndicator {
  private element: HTMLElement;
  private currentColor: 'blue' | 'green';
  private isLocalPlayer: boolean;

  render(player: Player, isYourTurn: boolean): void {
    // Show colored arrow + "YOUR TURN" text when isYourTurn
    // Show waiting state when opponent's turn
  }

  updateColor(color: 'blue' | 'green'): void {
    // Swap arrow color and background
  }
}
```

**AnimationController.ts** (new component):
```typescript
class AnimationController {
  playJackAnimation(type: 'two-eyed' | 'one-eyed', row: number, col: number): void {
    // Add .jack-wild or .jack-removal class to position
    // Auto-remove after animation completes
  }
}
```

**BoardRenderer.ts** (modifications):
```typescript
class BoardRenderer {
  // EXISTING: render(), highlightSequences(), markChipAsNew()

  // NEW:
  highlightLastMove(row: number, col: number, color: ChipColor): void {
    // Add .last-move class with color-specific glow
  }

  clearLastMoveHighlight(): void {
    // Remove .last-move from all positions
  }
}
```

### CSS Enhancements

**New Styles** (styles.css):
```css
/* Turn Indicator - Colored Arrow */
#turn-indicator {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

#turn-indicator.your-turn-blue::before {
  content: '▶';
  color: #5aa3ff;
  font-size: 1.5rem;
  animation: pulse 1.5s infinite;
}

#turn-indicator.your-turn-green::before {
  content: '▶';
  color: #4ade80;
  font-size: 1.5rem;
  animation: pulse 1.5s infinite;
}

#turn-indicator.waiting {
  opacity: 0.6;
  font-style: italic;
}

/* Last Move Highlight */
.last-move {
  position: relative;
  box-shadow: 0 0 20px var(--player-color);
  animation: lastMovePulse 2s ease-in-out infinite;
}

@keyframes lastMovePulse {
  0%, 100% { box-shadow: 0 0 15px var(--player-color); }
  50% { box-shadow: 0 0 30px var(--player-color); }
}

/* Jack Animations */
.jack-wild {
  animation: jackWildFlash 0.6s ease-out;
}

@keyframes jackWildFlash {
  0% { transform: scale(1); filter: brightness(1); }
  50% { transform: scale(1.2); filter: brightness(1.5); }
  100% { transform: scale(1); filter: brightness(1); }
}

.jack-removal {
  animation: jackRemovalSpin 0.8s ease-out;
}

@keyframes jackRemovalSpin {
  0% { transform: rotate(0deg) scale(1); opacity: 1; }
  50% { transform: rotate(180deg) scale(1.3); opacity: 0.7; }
  100% { transform: rotate(360deg) scale(0); opacity: 0; }
}
```

### API/Contract Changes

**No API changes required** - all modifications are frontend UI only.

**Event Flow** (using existing WebSocket events):

1. **Turn Change**:
   - Client receives `move_made` event
   - Updates `currentTurn` global variable
   - Calls `turnIndicator.render(currentPlayer, isYourTurn)`

2. **Last Move Highlight**:
   - Client receives `move_made` event with `{ row, col, color }`
   - Calls `boardRenderer.clearLastMoveHighlight()`
   - Calls `boardRenderer.highlightLastMove(row, col, color)`

3. **Jack Animation**:
   - Client plays card (Two-Eyed or One-Eyed Jack)
   - Client calls `animationController.playJackAnimation(type, row, col)`
   - Animation completes before move is sent to server
   - Server confirms move, broadcasts to opponent
   - Opponent receives `move_made` and replays animation

### Quickstart Guide

**Developer Testing Checklist**:

1. **Run existing tests**: `npm test` (verify no regressions)
2. **Test turn indicator**:
   - Start hot-seat game, verify blue/green arrow alternates
   - Start multiplayer game, verify "YOUR TURN" shows only on your turn
3. **Test last move highlight**:
   - Place chip, verify position glows with player color
   - Opponent places chip, verify their color shown
   - Place another chip, verify previous highlight cleared
4. **Test Jack animations**:
   - Play Two-Eyed Jack, verify wild flash animation
   - Play One-Eyed Jack, verify removal spin animation
5. **Test sequence fixes**:
   - Create sequence with free space, verify NOT detected
   - Create two sequences sharing 2+ positions, verify only one counted
   - Create two sequences sharing 1 position, verify both counted

**E2E Testing** (Playwright):
```bash
npm run test:e2e -- gameplay-ux.spec.ts
```

**Visual Regression**:
- Screenshot turn indicator in both states (your turn, waiting)
- Screenshot last move highlight for blue and green
- Video recording of Jack animations

## Next Steps

After Phase 1 design completion:

1. **Run agent context update**:
   ```bash
   .specify/scripts/bash/update-agent-context.sh claude
   ```

2. **Generate tasks** (use `/speckit.tasks` command):
   - Task breakdown for each user story
   - Test-first task ordering
   - Dependency tracking (sequence fixes before visual QA)

3. **Implementation** (use `/speckit.implement` command):
   - Execute tasks in order
   - Verify tests pass at each checkpoint
   - Manual QA for animations and visual feedback

**Branch**: `003-gameplay-ux-fixes`
**Spec**: `/Users/deepak/sequence-game/specs/003-gameplay-ux-fixes/spec.md`
**Plan**: `/Users/deepak/sequence-game/specs/003-gameplay-ux-fixes/plan.md`

---

**Status**: Ready for Phase 0 research and test strategy execution.
