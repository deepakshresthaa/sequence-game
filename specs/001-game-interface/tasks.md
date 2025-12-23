# Tasks: Interactive Sequence Game Interface

**Input**: Design documents from `/specs/001-game-interface/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Following TDD methodology (mandated by constitution). All tests written BEFORE implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `src/` at repository root
- Paths shown below follow plan.md structure

---

## Phase 1: Setup (Shared Infrastructure) ✅ COMPLETE

**Purpose**: Project initialization and basic structure

- [x] T001 Initialize Node.js project with package.json
- [x] T002 Install TypeScript 5.7.2, Vite 6.0, Vitest 3.0, and required dependencies
- [x] T003 [P] Create tsconfig.json with ES2020 target and strict mode
- [x] T004 [P] Create vite.config.ts for development server and build
- [x] T005 [P] Create vitest.config.ts with jsdom environment for browser testing
- [x] T006 Create project directory structure (src/game, src/ui, src/rules, src/utils, tests/unit, tests/integration, public)
- [x] T007 [P] Create public/index.html with game container elements
- [x] T008 [P] Create src/styles.css with base CSS reset and game layout
- [x] T009 [P] Create src/main.ts as application entry point
- [x] T010 [P] Create .gitignore for node_modules, dist, coverage
- [x] T011 [P] Add npm scripts to package.json (dev, build, test, test:coverage, type-check)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T012 [P] Create src/utils/Constants.ts with game constants (grid size, cards per player, sequence length)
- [x] T013 Create src/utils/BoardLayout.ts with official Sequence board card positions (10x10 layout)
- [x] T014 Write unit test for Card creation in tests/unit/Card.test.ts
- [x] T015 Implement src/game/Card.ts with Card interface, createCard(), and deck generation
- [x] T016 Write unit test for createDeck() function to verify 52 cards
- [x] T017 Implement shuffleDeck() and dealCards() functions in src/game/Card.ts
- [x] T018 Write unit test for Player creation in tests/unit/Player.test.ts
- [x] T019 Implement src/game/Player.ts with Player interface and initialization

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Game Board Visualization (Priority: P1) 🎯 MVP

**Goal**: Display 10x10 game board with card positions, corner markers, and responsive scaling

**Independent Test**: Load interface and verify 100 card positions displayed, corners marked, responsive on desktop/tablet

### Tests for User Story 1 (TDD - Write First)

- [ ] T020 [P] [US1] Write unit test for Board creation in tests/unit/Board.test.ts
- [ ] T021 [P] [US1] Write unit test for corner position detection in tests/unit/Board.test.ts
- [ ] T022 [P] [US1] Write integration test for board rendering in tests/integration/board-visualization.test.ts

### Implementation for User Story 1

- [ ] T023 [P] [US1] Implement src/game/Board.ts with createBoard(), getPosition(), findCardPositions()
- [ ] T024 [US1] Implement src/ui/BoardRenderer.ts with render() method for 10x10 grid DOM generation
- [ ] T025 [US1] Add CSS styling for board grid in src/styles.css (10x10 layout, card positions, corner indicators)
- [ ] T026 [US1] Update src/main.ts to initialize and render game board on page load
- [ ] T027 [US1] Add responsive CSS media queries for tablet (768px+) and desktop (1024px+)
- [ ] T028 [US1] Manual test: Verify board displays in Chrome, Firefox, Safari, Edge
- [ ] T029 [US1] Manual test: Verify board scales properly on tablet and desktop viewports

**Checkpoint**: User Story 1 complete and independently testable - MVP board visualization working

---

## Phase 4: User Story 2 - Interactive Card Hand Display (Priority: P1)

**Goal**: Display player hands with 7 cards each, card selection with visual feedback

**Independent Test**: Display sample hand of 7 cards, verify cards are clickable with visual feedback

### Tests for User Story 2 (TDD - Write First)

- [ ] T030 [P] [US2] Write unit test for card selection logic in tests/unit/CardHandRenderer.test.ts
- [ ] T031 [P] [US2] Write integration test for card hand interaction in tests/integration/card-hand.test.ts

### Implementation for User Story 2

- [ ] T032 [P] [US2] Implement src/ui/CardHandRenderer.ts with render(), highlightCard(), clearSelection()
- [ ] T033 [US2] Add card hand DOM elements to public/index.html (player1-hand, player2-hand)
- [ ] T034 [US2] Add CSS styling for card hand display in src/styles.css (card layout, hover effects, selection highlight)
- [ ] T035 [US2] Update src/main.ts to deal cards and render player hands
- [ ] T036 [US2] Implement card click event handler in src/ui/UIController.ts
- [ ] T037 [US2] Add visual feedback for card hover (CSS transform, shadow)
- [ ] T038 [US2] Implement card selection toggle (click to select, click again to deselect)
- [ ] T039 [US2] Manual test: Verify cards display with readable suit and rank
- [ ] T040 [US2] Manual test: Verify card selection highlights correctly

**Checkpoint**: User Story 2 complete - Players can view and select cards from their hand

---

## Phase 5: User Story 3 - Chip Placement Interaction (Priority: P1)

**Goal**: Place chips on board by clicking valid positions after selecting a card

**Independent Test**: Select card, verify valid positions highlighted, click places chip, invalid positions disabled

### Tests for User Story 3 (TDD - Write First)

- [ ] T041 [P] [US3] Write unit test for MoveValidator in tests/unit/MoveValidator.test.ts
- [ ] T042 [P] [US3] Write unit test for chip placement in tests/unit/Board.test.ts
- [ ] T043 [P] [US3] Write integration test for full turn cycle in tests/integration/chip-placement.test.ts

### Implementation for User Story 3

- [ ] T044 [P] [US3] Implement src/rules/MoveValidator.ts with canPlaceChip(), getValidPositions(), isDeadCard()
- [ ] T045 [US3] Implement placeChip() and removeChip() in src/game/Board.ts
- [ ] T046 [US3] Implement src/ui/ChipRenderer.ts with visual chip placement on board
- [ ] T047 [US3] Add board position click handler in src/ui/UIController.ts
- [ ] T048 [US3] Implement board position highlighting in src/ui/BoardRenderer.ts (highlightPositions(), clearHighlights())
- [ ] T049 [US3] Add CSS styling for valid/invalid position indicators in src/styles.css
- [ ] T050 [US3] Connect card selection to board highlighting (when card selected, highlight valid positions)
- [ ] T051 [US3] Implement chip placement logic (click valid position → place chip → move card to discard → draw new card)
- [ ] T052 [US3] Add visual feedback for invalid placement attempts (shake animation, error message)
- [ ] T053 [US3] Implement discard pile display in src/ui/BoardRenderer.ts
- [ ] T054 [US3] Manual test: Verify chips place correctly on matching card positions
- [ ] T055 [US3] Manual test: Verify invalid positions are blocked with feedback

**Checkpoint**: User Story 3 complete - Core gameplay (select card → place chip) fully functional - MVP COMPLETE

---

## Phase 6: User Story 4 - Special Card Handling (Priority: P2)

**Goal**: Two-Eyed Jacks (wild) and One-Eyed Jacks (removal) work correctly

**Independent Test**: Deal Jack cards, verify Two-Eyed Jacks allow placement anywhere, One-Eyed Jacks remove opponent chips

### Tests for User Story 4 (TDD - Write First)

- [ ] T056 [P] [US4] Write unit test for Two-Eyed Jack logic in tests/unit/MoveValidator.test.ts
- [ ] T057 [P] [US4] Write unit test for One-Eyed Jack logic in tests/unit/MoveValidator.test.ts
- [ ] T058 [P] [US4] Write integration test for special card gameplay in tests/integration/special-cards.test.ts

### Implementation for User Story 4

- [ ] T059 [P] [US4] Add isTwoEyedJack() and isOneEyedJack() helper functions to src/game/Card.ts
- [ ] T060 [US4] Update src/rules/MoveValidator.ts to handle Two-Eyed Jack (all empty positions valid)
- [ ] T061 [US4] Update src/rules/MoveValidator.ts to handle One-Eyed Jack (opponent chips valid, excluding sequences)
- [ ] T062 [US4] Update board highlighting to show all empty positions for Two-Eyed Jack
- [ ] T063 [US4] Update board highlighting to show removable opponent chips for One-Eyed Jack
- [ ] T064 [US4] Implement chip removal visual effect (fade out animation)
- [ ] T065 [US4] Add special card indicators in card hand display (visual badge or icon for Jacks)
- [ ] T066 [US4] Manual test: Verify Two-Eyed Jack allows wild placement
- [ ] T067 [US4] Manual test: Verify One-Eyed Jack removes opponent chips correctly

**Checkpoint**: User Story 4 complete - Special cards add strategic depth

---

## Phase 7: User Story 5 - Sequence Detection and Visualization (Priority: P2)

**Goal**: Detect five-in-a-row sequences and highlight them with visual effect

**Independent Test**: Place five chips in a row, verify sequence detected and highlighted within 200ms

### Tests for User Story 5 (TDD - Write First)

- [ ] T068 [P] [US5] Write unit test for horizontal sequence detection in tests/unit/SequenceDetector.test.ts
- [ ] T069 [P] [US5] Write unit test for vertical sequence detection in tests/unit/SequenceDetector.test.ts
- [ ] T070 [P] [US5] Write unit test for diagonal sequence detection in tests/unit/SequenceDetector.test.ts
- [ ] T071 [P] [US5] Write unit test for corner space handling in sequences in tests/unit/SequenceDetector.test.ts
- [ ] T072 [P] [US5] Write integration test for sequence visualization in tests/integration/sequence-detection.test.ts

### Implementation for User Story 5

- [ ] T073 [US5] Implement src/game/SequenceDetector.ts with detectSequences() algorithm
- [ ] T074 [US5] Implement sequence detection in 4 directions (horizontal, vertical, diagonal-down, diagonal-up)
- [ ] T075 [US5] Implement corner space handling (corners count as free for all players)
- [ ] T076 [US5] Add sequence tracking to src/game/GameState.ts
- [ ] T077 [US5] Implement highlightSequence() in src/ui/BoardRenderer.ts with visual effect
- [ ] T078 [US5] Add CSS styling for sequence highlighting in src/styles.css (outline, glow, or overlay)
- [ ] T079 [US5] Trigger sequence detection after each chip placement
- [ ] T080 [US5] Implement win condition check (two sequences → game over)
- [ ] T081 [US5] Add winner message display in src/ui/UIController.ts
- [ ] T082 [US5] Add CSS styling for winner modal/message in src/styles.css
- [ ] T083 [US5] Manual test: Verify all sequence directions detected (horizontal, vertical, both diagonals)
- [ ] T084 [US5] Manual test: Verify detection happens within 200ms (performance requirement)

**Checkpoint**: User Story 5 complete - Sequences detected and winning conditions enforced

---

## Phase 8: User Story 6 - Turn Indicator and Game Status (Priority: P2)

**Goal**: Clear indicators for whose turn it is and current turn phase

**Independent Test**: Advance through turns, verify indicators update correctly

### Tests for User Story 6 (TDD - Write First)

- [ ] T085 [P] [US6] Write unit test for TurnManager in tests/unit/TurnManager.test.ts
- [ ] T086 [P] [US6] Write unit test for turn state transitions in tests/unit/TurnManager.test.ts
- [ ] T087 [P] [US6] Write integration test for turn flow in tests/integration/turn-management.test.ts

### Implementation for User Story 6

- [ ] T088 [P] [US6] Implement src/rules/TurnManager.ts with initializeTurn(), advancePhase(), switchTurn()
- [ ] T089 [US6] Implement src/game/GameState.ts with currentTurn, turnPhase, winner tracking
- [ ] T090 [US6] Add turn indicator DOM element to public/index.html
- [ ] T091 [US6] Implement updateTurnDisplay() in src/ui/UIController.ts
- [ ] T092 [US6] Add CSS styling for turn indicators in src/styles.css (player color, active/inactive states)
- [ ] T093 [US6] Display turn phase instructions ("Select a card", "Place your chip")
- [ ] T094 [US6] Implement turn switching after chip placement
- [ ] T095 [US6] Prevent interactions during opponent's turn (disable card selection and board clicks)
- [ ] T096 [US6] Manual test: Verify turn indicator updates correctly
- [ ] T097 [US6] Manual test: Verify opponent cannot interact during other player's turn

**Checkpoint**: User Story 6 complete - Turn management provides clear game flow

---

## Phase 9: User Story 7 - Responsive and Accessible Controls (Priority: P3)

**Goal**: Touch and keyboard support for accessibility

**Independent Test**: Test on desktop and tablet, verify mouse, touch, and keyboard inputs work

### Tests for User Story 7 (TDD - Write First)

- [ ] T098 [P] [US7] Write integration test for touch interactions in tests/integration/touch-support.test.ts
- [ ] T099 [P] [US7] Write integration test for keyboard navigation in tests/integration/keyboard-support.test.ts

### Implementation for User Story 7

- [x] T100 [P] [US7] Add touch event handlers to card and board elements in src/ui/UIController.ts
- [x] T101 [US7] Implement touch event handling (touchstart, touchend) for cards and board positions
- [x] T102 [US7] Add keyboard event handlers for card selection (arrow keys, Enter)
- [x] T103 [US7] Implement keyboard navigation for board positions (arrow keys to move, Enter to place)
- [x] T104 [US7] Add CSS focus indicators for keyboard navigation in src/styles.css
- [x] T105 [US7] Ensure touch targets are minimum 44x44px (update CSS if needed)
- [x] T106 [US7] Add aria-labels for screen reader accessibility
- [x] T107 [US7] Manual test: Verify touch input works on tablet devices
- [x] T108 [US7] Manual test: Verify keyboard navigation works (Tab, arrows, Enter)

**Checkpoint**: User Story 7 complete - Game accessible on touch and keyboard

---

## Phase 10: Edge Cases & Polish

**Purpose**: Handle edge cases and cross-cutting concerns

- [x] T109 [P] Write unit test for dead card detection in tests/unit/MoveValidator.test.ts
- [x] T110 [P] Write integration test for dead card handling in tests/integration/edge-cases.test.ts
- [x] T111 Implement dead card detection in src/rules/MoveValidator.ts (both positions occupied)
- [x] T112 Implement dead card discard UI in src/ui/UIController.ts (show "Discard Dead Card" button)
- [x] T113 Implement dead card discard logic (discard card → draw new card)
- [x] T114 [P] Add "New Game" button functionality in src/ui/UIController.ts
- [x] T115 [P] Implement game reset in src/game/GameState.ts (reset board, redeal cards, reset turns)
- [ ] T116 [P] Add error message display system in src/ui/UIController.ts
- [ ] T117 [P] Add game state persistence to LocalStorage (optional feature)
- [x] T118 [P] Add animation for chip placement (smooth fade-in)
- [x] T119 [P] Add animation for card selection (lift effect)
- [ ] T120 [P] Add sound effects for chip placement and sequence completion (optional)
- [x] T121 Run full integration test suite (tests/integration/) to verify all user stories
- [ ] T122 Run test coverage report (npm run test:coverage) and verify >80% coverage
- [ ] T123 Perform cross-browser testing (Chrome, Firefox, Safari, Edge)
- [ ] T124 Perform performance testing (verify <3s load, <100ms interactions, 60 FPS)
- [ ] T125 Manual play-testing: Complete full game to verify fun factor and usability

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-9)**: All depend on Foundational phase completion
  - User stories can proceed in parallel (if staffed) after Foundational complete
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Phase 10)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Depends on Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Depends on Foundational (Phase 2) - No dependencies on other stories
- **User Story 3 (P1)**: Depends on US1 (board) and US2 (cards) - Integrates both
- **User Story 4 (P2)**: Depends on US3 (chip placement) - Extends placement logic
- **User Story 5 (P2)**: Depends on US3 (chip placement) - Adds sequence detection
- **User Story 6 (P2)**: Depends on US3 (turns happen after placement) - Independent otherwise
- **User Story 7 (P3)**: Depends on US1-3 (all interactive elements) - Adds input modes

### Within Each User Story

- **TDD Flow**: Tests MUST be written and FAIL before implementation
- **Module Order**:
  1. Write tests (can be parallel if testing different modules)
  2. Implement game logic (models, rules, state)
  3. Implement UI rendering
  4. Wire event handlers
  5. Add CSS styling
  6. Manual testing
- **Story Completion**: Story fully functional before moving to next priority

### Parallel Opportunities

- **Setup Phase**: Tasks T003-T011 (all config files) can run in parallel
- **Foundational Phase**: Tests T014, T016, T018 can run in parallel; Implementations depend on their tests
- **Within User Stories**: Test tasks marked [P] can run in parallel (testing different modules)
- **User Stories**: After Foundational complete, US1 and US2 can be developed in parallel (different components)
- **Polish Phase**: Most polish tasks (T109, T114, T115, T116, T117, T118, T119, T120) can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together (TDD - write first):
- T020 [P] [US1] Write unit test for Board creation
- T021 [P] [US1] Write unit test for corner position detection
- T022 [P] [US1] Write integration test for board rendering

# Then launch parallel implementations:
- T023 [P] [US1] Implement src/game/Board.ts
- T025 [US1] Add CSS styling (can be parallel with Board.ts)
```

---

## Implementation Strategy

### MVP First (User Stories 1-3 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Board visualization)
4. Complete Phase 4: User Story 2 (Card hand)
5. Complete Phase 5: User Story 3 (Chip placement)
6. **STOP and VALIDATE**: Play test complete turn cycle
7. **MVP COMPLETE**: Playable hot-seat Sequence game

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 (Board) → Test independently → Playable board display
3. Add User Story 2 (Cards) → Test independently → Interactive card hand
4. Add User Story 3 (Placement) → Test independently → **MVP: Playable game**
5. Add User Story 4 (Special cards) → Test independently → Enhanced gameplay
6. Add User Story 5 (Sequences) → Test independently → Win conditions
7. Add User Story 6 (Turns) → Test independently → Clear game flow
8. Add User Story 7 (Accessibility) → Test independently → Polished UX
9. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers after Foundational phase completes:

1. Team completes Setup + Foundational together
2. Once Foundational done:
   - **Developer A**: User Story 1 (Board) + User Story 2 (Cards) - Parallel work
   - **Developer B**: Wait for US1+US2, then User Story 3 (Placement)
   - **Developer C**: User Story 6 (Turns) - Can start independently
3. After MVP (US1-3):
   - **Developer A**: User Story 4 (Special cards)
   - **Developer B**: User Story 5 (Sequences)
   - **Developer C**: User Story 7 (Accessibility)

---

## Notes

- **TDD Mandatory**: Constitution requires tests written before code (Red-Green-Refactor)
- **[P] tasks** = different files, no dependencies - can run in parallel
- **[Story] label** maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests FAIL before implementing (Red in Red-Green-Refactor)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- **MVP Scope**: User Stories 1-3 (Tasks T001-T055) = playable Sequence game
- **Full Feature**: All 7 user stories (Tasks T001-T125) = polished, accessible game

---

**Total Tasks**: 125
**MVP Tasks**: T001-T055 (55 tasks)
**Test Tasks**: 31 (25% of total - TDD approach)
**Parallel Opportunities**: 40+ tasks can run in parallel across team
**Independent Test Criteria**: Each user story (US1-US7) has specific test verification
