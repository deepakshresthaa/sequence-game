# Data Model: Gameplay UX Improvements & Rule Fixes

**Feature**: 003-gameplay-ux-fixes
**Date**: 2025-12-23
**Status**: Phase 1 Design

## Overview

This document defines data model extensions and modifications needed to support enhanced turn indicators, last move visualization, Jack card animations, and sequence overlap validation.

---

## 1. Board Position Extensions

### Current Model (Board.ts:12-19)

```typescript
interface BoardPosition {
  row: number;
  col: number;
  cardId: string | null;
  chip: ChipColor | null;
  isCorner: boolean;
  isPartOfSequence: boolean;
}
```

### Proposed Extension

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

**Fields**:
- `lastMoveBy`: Tracks which player made the last move to this position
  - `null`: No recent move (default state)
  - `'blue'` or `'green'`: Last move was by this player
  - Cleared when a new move is made elsewhere

**Rationale**:
- Minimal change (1 optional field, backward compatible)
- Enables last move highlighting without separate global state
- Easier to test and serialize
- Supports future features (move history, undo)

**Migration**:
- Add field with default value `null` in `createBoard()`
- Update `setChip()` to clear all other `lastMoveBy` and set current position

---

## 2. Sequence Detection Extensions

### Current Model (SequenceDetector.ts:13-25)

```typescript
export interface SequencePosition {
  row: number;
  col: number;
}

export interface Sequence {
  player: ChipColor;
  positions: SequencePosition[];
  direction: 'horizontal' | 'vertical' | 'diagonal-down' | 'diagonal-up';
}
```

### Proposed Extension

**No changes to interfaces** - Sequence data model is sufficient.

**New Helper Functions** (not exported, internal use):

```typescript
/**
 * Count shared positions between two sequences
 * @param seq1 First sequence
 * @param seq2 Second sequence
 * @returns Number of positions both sequences share
 */
function countSharedPositions(seq1: Sequence, seq2: Sequence): number {
  let count = 0;
  for (const pos1 of seq1.positions) {
    for (const pos2 of seq2.positions) {
      if (pos1.row === pos2.row && pos1.col === pos2.col) {
        count++;
      }
    }
  }
  return count;
}

/**
 * Validate overlap between two sequences
 * Official rules: Sequences can share at most 1 position
 * @param seq1 First sequence
 * @param seq2 Second sequence
 * @returns true if overlap is valid (≤1 shared position)
 */
function hasValidOverlap(seq1: Sequence, seq2: Sequence): boolean {
  return countSharedPositions(seq1, seq2) <= 1;
}
```

**Modified Export**:

```typescript
/**
 * Check if a player has won (2 sequences with valid overlap)
 * @param sequences All detected sequences
 * @param player Player to check
 * @returns true if player has 2+ valid sequences
 */
export function hasWon(sequences: Sequence[], player: ChipColor): boolean {
  const playerSeqs = sequences.filter(seq => seq.player === player);

  if (playerSeqs.length < 2) return false;

  // Validate all pairs have valid overlap (≤1 shared position)
  for (let i = 0; i < playerSeqs.length; i++) {
    for (let j = i + 1; j < playerSeqs.length; j++) {
      if (!hasValidOverlap(playerSeqs[i], playerSeqs[j])) {
        return false; // Invalid overlap detected
      }
    }
  }

  return true; // Has 2+ sequences, all with valid overlaps
}
```

**Complexity**: O(n² * m²) where n = number of player sequences, m = 5 (sequence length)
- Worst case: 4 sequences → 6 pairwise checks → 150 position comparisons
- Acceptable for game context (n typically ≤3)

---

## 3. UI State Models

### Turn Indicator State (New Component)

```typescript
// src/ui/TurnIndicator.ts

interface TurnIndicatorState {
  currentPlayer: 0 | 1;
  currentPlayerColor: 'blue' | 'green';
  isYourTurn: boolean;  // For multiplayer mode
  isWaiting: boolean;   // Opponent's turn or network lag
}

class TurnIndicator {
  private element: HTMLElement;
  private state: TurnIndicatorState;

  constructor(elementId: string) {
    this.element = document.getElementById(elementId)!;
    this.state = {
      currentPlayer: 0,
      currentPlayerColor: 'blue',
      isYourTurn: true,
      isWaiting: false,
    };
  }

  /**
   * Update turn indicator display
   * @param player Current player index (0 or 1)
   * @param isYourTurn Whether it's the local player's turn (multiplayer)
   */
  update(player: 0 | 1, isYourTurn: boolean): void {
    this.state.currentPlayer = player;
    this.state.currentPlayerColor = player === 0 ? 'blue' : 'green';
    this.state.isYourTurn = isYourTurn;
    this.state.isWaiting = !isYourTurn;

    this.render();
  }

  private render(): void {
    // Clear existing classes
    this.element.className = 'turn-indicator';

    if (this.state.isYourTurn) {
      // Show colored arrow + "YOUR TURN" text
      this.element.classList.add(`your-turn-${this.state.currentPlayerColor}`);
      this.element.textContent = 'YOUR TURN';
    } else {
      // Show waiting state
      this.element.classList.add('waiting');
      this.element.textContent = `Waiting for ${this.state.currentPlayerColor} player...`;
    }
  }
}
```

**State Transitions**:
1. Hot-seat mode: `isYourTurn` always `true`, alternates `currentPlayerColor`
2. Multiplayer mode: `isYourTurn` toggles based on server events, local player sees "YOUR TURN" only on their turn

---

### Animation Controller State (New Component)

```typescript
// src/ui/AnimationController.ts

type JackType = 'two-eyed' | 'one-eyed';

interface AnimationQueueItem {
  type: JackType;
  row: number;
  col: number;
  timestamp: number;
}

class AnimationController {
  private queue: AnimationQueueItem[] = [];
  private isPlaying: boolean = false;

  /**
   * Trigger Jack card animation
   * @param type Type of Jack card (two-eyed wild or one-eyed removal)
   * @param row Board position row
   * @param col Board position column
   */
  playJackAnimation(type: JackType, row: number, col: number): Promise<void> {
    const element = document.querySelector(
      `.board-position[data-row="${row}"][data-col="${col}"]`
    );

    if (!element) {
      return Promise.resolve();
    }

    // Add animation class
    const className = type === 'two-eyed' ? 'jack-wild' : 'jack-removal';
    element.classList.add(className);

    // Return promise that resolves when animation completes
    return new Promise((resolve) => {
      const duration = type === 'two-eyed' ? 1000 : 800;

      setTimeout(() => {
        element.classList.remove(className);
        resolve();
      }, duration);
    });
  }
}
```

**No Persistent State**: Animations are one-shot effects, no state to track beyond DOM classes.

---

### Last Move Highlight State

**Strategy**: Use `BoardPosition.lastMoveBy` field (no separate state)

**Rendering Logic** (BoardRenderer.ts extension):

```typescript
class BoardRenderer {
  // ... existing methods ...

  /**
   * Highlight the last move made
   * @param row Position row
   * @param col Position column
   * @param color Player color who made the move
   */
  highlightLastMove(row: number, col: number, color: ChipColor): void {
    // Clear all previous highlights
    this.clearLastMoveHighlight();

    // Add highlight class to position
    const element = this.container.querySelector(
      `.board-position[data-row="${row}"][data-col="${col}"]`
    );

    if (element) {
      element.classList.add('last-move', `last-move-${color}`);
      element.style.setProperty('--player-color',
        color === 'blue' ? '#5aa3ff' : '#4ade80'
      );
    }
  }

  /**
   * Clear all last move highlights
   */
  clearLastMoveHighlight(): void {
    const highlights = this.container.querySelectorAll('.last-move');
    highlights.forEach(el => {
      el.classList.remove('last-move', 'last-move-blue', 'last-move-green');
      el.style.removeProperty('--player-color');
    });
  }
}
```

---

## 4. Integration with Existing State

### Main.ts Global State (Current)

```typescript
// Existing global variables (main.ts)
let gameBoard: Board;
let currentPlayers: Player[];
let currentTurn: number;  // 0 or 1
let selectedCardId: string | null;
let remainingDeck: any[];
let isMultiplayerMode: boolean;
let currentPlayerIndex: number;
```

### New UI Component Instances (main.ts additions)

```typescript
// NEW: UI component instances
let turnIndicator: TurnIndicator;
let animationController: AnimationController;

// Initialize during setup
function initializeGame() {
  // ... existing initialization ...

  turnIndicator = new TurnIndicator('turn-indicator');
  animationController = new AnimationController();

  // Initial render
  const isYourTurn = !isMultiplayerMode || currentPlayerIndex === currentTurn;
  turnIndicator.update(currentTurn, isYourTurn);
}
```

### Event Handler Updates

**After move completion**:

```typescript
function completeMoveAndCheckWin() {
  // ... existing move logic ...

  // Update turn indicator
  const nextTurn = (currentTurn + 1) % 2;
  const isYourTurn = !isMultiplayerMode || currentPlayerIndex === nextTurn;
  turnIndicator.update(nextTurn, isYourTurn);

  // Highlight last move
  boardRenderer.highlightLastMove(lastRow, lastCol, currentPlayers[currentTurn].color);

  currentTurn = nextTurn;
}
```

**On Jack card usage**:

```typescript
async function handleJackCardPlacement(type: 'two-eyed' | 'one-eyed', row: number, col: number) {
  // Play animation first
  await animationController.playJackAnimation(type, row, col);

  // Then process move
  if (type === 'two-eyed') {
    // Wild placement logic
  } else {
    // Chip removal logic
  }
}
```

---

## 5. Data Flow Diagrams

### Turn Change Flow

```
User/Server Event
       ↓
updateTurnIndicator(player, isYourTurn)
       ↓
turnIndicator.update(player, isYourTurn)
       ↓
turnIndicator.render()
       ↓
DOM updates (classes + text)
       ↓
CSS animations trigger (pulse for "YOUR TURN")
```

### Last Move Highlight Flow

```
Move Made (local or from server)
       ↓
boardRenderer.clearLastMoveHighlight()
       ↓
boardRenderer.highlightLastMove(row, col, color)
       ↓
DOM updates (classes + CSS variables)
       ↓
CSS animation plays (600ms pulse or 2s infinite)
```

### Jack Animation Flow

```
Jack Card Selected
       ↓
animationController.playJackAnimation(type, row, col)
       ↓
Add CSS class (.jack-wild or .jack-removal)
       ↓
CSS keyframe animation runs (1s or 800ms)
       ↓
setTimeout → Remove class after duration
       ↓
Promise resolves → Continue with move logic
```

### Sequence Overlap Validation Flow

```
Player completes 2nd sequence
       ↓
detectSequences(board) → all sequences found
       ↓
hasWon(sequences, player)
       ↓
Filter playerSeqs
       ↓
For each pair: hasValidOverlap(seq1, seq2)
       ↓
  countSharedPositions(seq1, seq2)
       ↓
  If count ≤ 1 → valid, continue
  If count > 1 → return false (no win)
       ↓
All pairs valid → return true (player wins)
```

---

## 6. Migration Strategy

### Phase 1: Data Model Updates (No UI changes)

1. Add `lastMoveBy` field to `BoardPosition` interface
2. Update `createBoard()` to initialize `lastMoveBy: null`
3. Add helper functions to SequenceDetector.ts (not exported)
4. Update `hasWon()` to validate overlaps

**Tests**: Unit tests for overlap validation, Board.test.ts for lastMoveBy

### Phase 2: UI Components (Isolated)

1. Create TurnIndicator.ts and AnimationController.ts
2. Add CSS animations and classes
3. Write unit tests for components

**Tests**: UI component tests with jsdom

### Phase 3: Integration (Wire to main.ts)

1. Instantiate UI components in main.ts
2. Update event handlers to call new methods
3. Verify multiplayer sync

**Tests**: Integration tests + E2E Playwright tests

### Phase 4: Accessibility (Final pass)

1. Add `prefers-reduced-motion` CSS
2. Add ARIA live regions for turn changes
3. Test with screen readers

**Tests**: Accessibility audit with axe-core

---

## Summary

**New Interfaces**: 2 (TurnIndicatorState, AnimationQueueItem - internal)
**Modified Interfaces**: 1 (BoardPosition + 1 field)
**New Components**: 2 (TurnIndicator, AnimationController)
**Modified Components**: 2 (BoardRenderer + 2 methods, SequenceDetector + overlap validation)
**Migration Risk**: Low (all changes backward compatible, additive)
**Test Coverage Target**: 100% for new overlap logic, 100% statement coverage for UI components

---

**Status**: Data model design complete
**Ready for**: Test writing and implementation
