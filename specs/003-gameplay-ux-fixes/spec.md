# Feature Specification: Gameplay UX Improvements & Rule Fixes

**Feature Branch**: `003-gameplay-ux-fixes`
**Created**: 2025-12-23
**Status**: Draft
**Input**: User description: "work on this issues turn indicator -- more visible maybe on the side

last played move indicator -- with colors on board so the next player where the opponenet placed chipt

Animation to show jack was used while adding a piece or removing piece from board

free is not counted to make sequence

sequence sules not being followed - two sequence can only have only one link in common."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Enhanced Turn Visibility (Priority: P1)

As a player, I need to clearly see whose turn it is at all times, so I don't make mistakes about when to play and can stay focused on the game strategy rather than figuring out game state.

**Why this priority**: Turn confusion is the most common source of player frustration and errors. Without clear turn indication, players may attempt moves out of turn or waste time waiting when it's actually their turn. This is the foundation for all other UX improvements.

**Independent Test**: Can be fully tested by starting a game and observing the turn indicator throughout the game. Delivers immediate value by reducing turn-related confusion and support questions.

**Acceptance Scenarios**:

1. **Given** a multiplayer game is in progress, **When** it is my turn, **Then** I see a highly visible indicator showing it's my turn (distinct from when it's opponent's turn)
2. **Given** a multiplayer game is in progress, **When** it is my opponent's turn, **Then** I see a clear indicator showing I must wait
3. **Given** the turn changes from opponent to me, **When** the turn transition occurs, **Then** the turn indicator updates immediately and is clearly noticeable

---

### User Story 2 - Last Move Visualization (Priority: P1)

As a player, I need to see where my opponent just played (with color indication), so I can understand the current board state and plan my next move without having to memorize the entire board or ask "where did they go?"

**Why this priority**: In multiplayer games, players often look away or get distracted. Without a clear indication of the last move, they waste time scanning the board or asking the opponent to repeat their move. This is critical for game flow and player engagement.

**Independent Test**: Can be fully tested by making moves in a two-player game and verifying the last-played position is highlighted with the player's color. Delivers value by eliminating confusion about recent moves.

**Acceptance Scenarios**:

1. **Given** my opponent just placed a chip, **When** I view the board, **Then** I see the most recently placed chip highlighted or marked distinctly with their color
2. **Given** I just placed a chip, **When** my opponent views their board, **Then** they see my last move highlighted with my color
3. **Given** multiple moves have been made, **When** viewing the board, **Then** only the most recent move is specially marked (previous highlights removed)
4. **Given** a chip was removed using a One-Eyed Jack, **When** viewing the board, **Then** the position where the chip was removed is temporarily indicated

---

### User Story 3 - Jack Card Visual Feedback (Priority: P2)

As a player, I need to see a clear animation or indicator when a Jack card is used (either Two-Eyed for wild placement or One-Eyed for removal), so I understand what just happened and know that special card rules were applied.

**Why this priority**: Jack cards have special rules (wild placement or chip removal) that confuse new players. Visual feedback helps players learn the rules and confirms that the special action was intentional, not a bug.

**Independent Test**: Can be fully tested by playing Jack cards and observing the animations. Delivers value by improving rule comprehension and reducing "is this a bug?" confusion.

**Acceptance Scenarios**:

1. **Given** I play a Two-Eyed Jack (wild card), **When** I place it on any open position, **Then** I see a distinct animation or visual effect indicating a wild card was used
2. **Given** I play a One-Eyed Jack (removal card), **When** I remove an opponent's chip, **Then** I see a distinct animation showing the chip being removed (different from normal placement animation)
3. **Given** my opponent plays a Jack card, **When** viewing the result, **Then** I see visual feedback indicating which type of Jack was used

---

### User Story 4 - Correct Sequence Detection (Priority: P1)

As a player, I need the game to correctly identify valid sequences according to official Sequence rules, so I can trust the game's winner determination and strategy around creating sequences.

**Why this priority**: Incorrect sequence detection breaks game integrity. If multiple sequences share more than one position (violating official overlap rules), the game becomes unfair and unplayable. This is a game-breaking bug that must be fixed.

**Independent Test**: Can be fully tested by creating various sequence patterns (with free spaces, overlapping sequences) and verifying detection follows official rules. Delivers value by ensuring fair gameplay.

**Acceptance Scenarios**:

1. **Given** I have 5 chips in a row with no free spaces, **When** the game checks for sequences, **Then** it is correctly identified as a valid sequence
2. **Given** I have 4 chips and 1 corner free space in a row, **When** the game checks for sequences, **Then** it IS counted as a valid sequence (corners count as wildcards per official rules)
3. **Given** I have two sequences that share exactly 1 chip position, **When** the game checks for sequences, **Then** both sequences are valid and counted
4. **Given** I attempt to create two sequences that would share 2 or more chip positions, **When** the game checks for sequences, **Then** only one sequence is counted (sequences can share at most 1 position)
5. **Given** I complete my second valid sequence, **When** sequence detection runs, **Then** I am immediately declared the winner

---

### Edge Cases

- What happens when a player attempts to place a chip on a position that was just highlighted as the last move?
- How does the turn indicator behave during network latency or reconnection?
- What if both players somehow create their second sequence simultaneously (race condition)?
- How are sequences counted when free spaces are in corner positions (which appear in multiple potential sequences)?
- What happens if a One-Eyed Jack removes a chip that was part of a sequence? Does the sequence still count?
- How does the system handle rapid turn changes (player makes move immediately after receiving turn)?

## Requirements *(mandatory)*

### Functional Requirements

**Turn Indicator Enhancement:**
- **FR-001**: System MUST display a highly visible turn indicator showing which player's turn it is
- **FR-002**: Turn indicator MUST show a colored arrow (blue or green matching the player's color) with "YOUR TURN" text when it is the player's turn
- **FR-003**: Turn indicator MUST update immediately when turn changes
- **FR-004**: Turn indicator MUST use distinct visual states for "your turn" vs "opponent's turn" (arrow with text vs waiting state)

**Last Move Visualization:**
- **FR-005**: System MUST highlight the most recently placed chip on the board
- **FR-006**: Last move highlight MUST include the player's color (blue or green)
- **FR-007**: System MUST clear previous move highlights when a new move is made
- **FR-008**: Last move highlight MUST persist until the next move is made
- **FR-009**: System MUST indicate when a chip was removed (One-Eyed Jack), not just when placed

**Jack Card Visual Feedback:**
- **FR-010**: System MUST display a distinct animation when a Two-Eyed Jack is played (wild placement)
- **FR-011**: System MUST display a distinct animation when a One-Eyed Jack is played (chip removal)
- **FR-012**: Jack card animations MUST be clearly different from normal chip placement animations
- **FR-013**: Jack card animations MUST be visible to both players

**Sequence Rule Corrections:**
- **FR-014**: System MUST count corner free spaces as wildcards for any player's sequence (official Sequence rules)
- **FR-015**: System MUST require exactly 5 positions in a row (4 chips + 1 corner OR 5 chips) for a valid sequence
- **FR-016**: System MUST allow two sequences to share at most 1 chip position
- **FR-017**: System MUST reject sequences that would share 2 or more positions with an existing sequence
- **FR-018**: System MUST correctly detect and count all valid sequences for each player
- **FR-019**: System MUST declare a winner when a player achieves 2 valid sequences

### Key Entities

- **Turn Indicator**: Visual component showing current turn state (your turn, opponent's turn, waiting)
- **Move Highlight**: Visual marker on board position indicating the last played move, including player color
- **Jack Animation**: Visual effect displayed when special Jack cards are used
- **Sequence**: Pattern of 5 consecutive chips (same color) in a row, excluding free spaces, with overlap rules enforced

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Players can identify whose turn it is within 1 second of viewing the game screen
- **SC-002**: Players can locate the last move made by their opponent within 2 seconds without asking
- **SC-003**: Players understand which type of Jack was played (wild vs removal) based on visual feedback alone
- **SC-004**: Sequence detection produces zero false positives (invalid sequences counted) and zero false negatives (valid sequences missed)
- **SC-005**: 100% of games with 2 valid sequences correctly declare a winner
- **SC-006**: Reduce player confusion about "whose turn is it" by 80% (measured by support questions or in-game errors)
- **SC-007**: Eliminate game integrity issues related to incorrect sequence counting

## Assumptions *(optional)*

- Players are using the existing multiplayer web-based game
- Turn indicator will be visible on all screen sizes (mobile and desktop)
- Animations will be performant and not cause lag
- Both players see animations synchronously (or within acceptable network latency)
- Official Sequence game rules define free spaces as non-counting toward sequences
- Official Sequence game rules allow sequences to share exactly 1 position
- The game already has basic sequence detection logic that needs fixing, not building from scratch

## Dependencies *(optional)*

- Existing game board rendering system
- Existing chip placement logic
- Existing sequence detection algorithm (to be fixed)
- Multiplayer synchronization for showing last moves to both players
- Animation capabilities in the current UI framework

## Out of Scope *(optional)*

- Changing the core game rules beyond fixing the sequence detection bugs
- Adding new card types or game modes
- Implementing an undo/redo system
- Adding game history or move replay features
- Implementing AI opponents
- Changing the visual design of chips or board (only adding indicators/animations)
