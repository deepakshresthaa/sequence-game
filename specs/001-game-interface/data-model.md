# Data Model: Interactive Sequence Game Interface

**Feature**: 001-game-interface
**Date**: 2025-12-22
**Status**: Draft

## Overview

This document defines the core data entities for the Sequence board game interface. All entities are designed to be serializable for future multiplayer synchronization and state persistence.

## Core Entities

### Card

Represents a standard playing card from the deck.

**Attributes**:
- `suit`: String - One of "hearts", "diamonds", "clubs", "spades"
- `rank`: String - One of "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"
- `id`: String - Unique identifier (e.g., "hearts-A", "clubs-10")

**Special Cards**:
- Two-Eyed Jacks: "hearts-J" and "diamonds-J" (wild cards)
- One-Eyed Jacks: "spades-J" and "clubs-J" (removal cards)

**Validation Rules**:
- Suit must be one of the four valid suits
- Rank must be one of the 13 valid ranks
- ID format: `${suit}-${rank}`

**Relationships**:
- Cards belong to either the Deck, a Player Hand, or the Discard Pile
- Cards map to Board Positions (except Jacks which have no fixed positions)

---

### Board Position

Represents a single space on the 10x10 game board.

**Attributes**:
- `row`: Number - Row index (0-9)
- `col`: Number - Column index (0-9)
- `cardId`: String | null - The card this position represents (null for corner spaces)
- `chip`: Chip | null - The chip placed on this position (null if empty)
- `isCorner`: Boolean - Whether this is a bonus corner space
- `isPartOfSequence`: Boolean - Whether this position is part of a completed sequence

**Special Positions**:
- Corner positions (0,0), (0,9), (9,0), (9,9): `isCorner = true`, `cardId = null`
- These corners act as free spaces for all players

**Validation Rules**:
- Row and col must be 0-9
- Corner positions must have `cardId = null`
- Non-corner positions must have a valid `cardId`
- Cannot place chip on occupied position (unless using One-Eyed Jack for removal)

**Relationships**:
- 100 Board Positions form the Game Board
- Each position (except corners) maps to exactly one Card type
- Each position can hold at most one Chip

---

### Chip

Represents a colored marker placed on the board.

**Attributes**:
- `color`: String - "blue" or "green" (for 2-player game)
- `playerId`: Number - ID of the player who owns this chip (1 or 2)
- `position`: Object - Reference to Board Position `{row, col}`
- `isLocked`: Boolean - True if part of a completed sequence (cannot be removed)

**Validation Rules**:
- Color must match player's assigned color
- Position must be valid and available
- Cannot remove locked chips with One-Eyed Jack

**Relationships**:
- Each Chip is owned by one Player
- Each Chip occupies one Board Position
- Multiple Chips can form a Sequence

---

### Player

Represents one of the two players in the game.

**Attributes**:
- `id`: Number - Player identifier (1 or 2)
- `name`: String - Player name (default: "Player 1", "Player 2")
- `color`: String - Chip color ("blue" or "green")
- `hand`: Card[] - Array of cards in player's hand (7 cards for 2-player)
- `sequencesCompleted`: Number - Count of sequences formed (0-2)

**Validation Rules**:
- Hand size must be 7 cards (for 2-player game)
- Cannot have more than 2 sequences (game ends at 2)
- Each player must have unique color

**Relationships**:
- Each Player has a Hand of Cards
- Each Player owns Chips on the Board
- Two Players form a Game

---

### Sequence

Represents five consecutive chips of the same color forming a line.

**Attributes**:
- `positions`: BoardPosition[] - Array of 5 positions forming the sequence
- `playerId`: Number - Player who formed this sequence
- `direction`: String - "horizontal", "vertical", or "diagonal"
- `startPosition`: Object - `{row, col}` of first position
- `endPosition`: Object - `{row, col}` of last position

**Validation Rules**:
- Must contain exactly 5 positions
- All positions must have chips of the same color
- Positions must be consecutive in one direction
- Can use corner spaces as free spaces

**Detection Algorithm**:
- After each chip placement, check 4 directions: horizontal, vertical, diagonal-down, diagonal-up
- Search bidirectionally from placed chip
- Count consecutive chips of same color (including corners)
- If count >= 5, sequence detected

**Relationships**:
- One Sequence belongs to one Player
- One Sequence locks 5 Board Positions
- A player needs 2 Sequences to win

---

### Game State

Central state manager for the entire game.

**Attributes**:
- `board`: BoardPosition[][] - 10x10 grid of positions
- `players`: [Player, Player] - Tuple of two players
- `deck`: Card[] - Remaining cards in deck
- `discardPile`: Card[] - Cards that have been played
- `currentTurn`: Number - ID of player whose turn it is (1 or 2)
- `turnPhase`: String - "selectCard" | "placeChip" | "gameOver"
- `selectedCard`: Card | null - Card currently selected by active player
- `sequences`: Sequence[] - All completed sequences
- `winner`: Number | null - ID of winning player (null if game ongoing)

**State Transitions**:
```
selectCard -> (player selects card) -> placeChip
placeChip -> (player places chip) -> checkSequence
checkSequence -> (if < 2 sequences) -> nextTurn -> selectCard
checkSequence -> (if 2 sequences) -> gameOver
```

**Validation Rules**:
- Turn phase must progress in order
- Selected card must belong to current player's hand
- Cannot place chip unless card selected
- Game ends when one player reaches 2 sequences

**Relationships**:
- Game State contains all entities
- Game State manages turn progression
- Game State is root of state tree for future serialization

---

### Turn State

Tracks the current turn and phase.

**Attributes**:
- `currentPlayer`: Number - ID of active player (1 or 2)
- `phase`: String - "selectCard" | "placeChip"
- `selectedCard`: Card | null - Currently selected card
- `validPositions`: BoardPosition[] | null - Available positions for current card

**State Transitions**:
1. **selectCard phase**:
   - Player clicks card from hand
   - Card becomes `selectedCard`
   - System calculates `validPositions`
   - Transition to placeChip phase

2. **placeChip phase**:
   - Player clicks valid board position
   - Chip placed, card moved to discard
   - Hand replenished from deck
   - Check for sequence
   - Switch to other player
   - Return to selectCard phase

**Special Cases**:
- **Dead Card**: If selected card has no valid positions, allow discard and draw
- **Two-Eyed Jack**: All empty positions are valid
- **One-Eyed Jack**: All opponent chips (not in sequences) are valid

---

## Data Persistence

### LocalStorage Schema (Optional Feature)

For saving game state between sessions:

```javascript
{
  "gameState": {
    "board": [[BoardPosition, ...], ...],
    "players": [Player, Player],
    "deck": [Card, ...],
    "discardPile": [Card, ...],
    "currentTurn": 1,
    "turnPhase": "selectCard",
    "sequences": [Sequence, ...],
    "timestamp": "2025-12-22T10:30:00Z"
  }
}
```

**Key**: "sequence-game-state"
**Storage Limit**: ~5MB available, game state estimated < 50KB

---

## Board Layout Configuration

### Official Sequence Board Card Positions

The 10x10 board has a specific card layout per official Sequence rules. This will be defined in `src/utils/BoardLayout.ts`:

**Corner Positions** (free for all players):
- (0,0), (0,9), (9,0), (9,9) = Free spaces

**Card Mapping**:
Each of the 52 cards (minus 4 Jacks) appears exactly twice on the board at fixed positions. The exact layout must match the official Sequence board game.

**Implementation Note**: Hard-code the board layout array based on official Sequence board image/rules to ensure accuracy.

---

## Sequence Detection Algorithm

### Overview
After each chip placement, check for sequences in 4 directions from the newly placed chip.

### Algorithm

```
function detectSequences(boardPosition: {row, col}, color: string): Sequence[] {
  const directions = [
    {dr: 0, dc: 1},  // horizontal
    {dr: 1, dc: 0},  // vertical
    {dr: 1, dc: 1},  // diagonal down-right
    {dr: 1, dc: -1}  // diagonal down-left
  ]

  const sequences = []

  for each direction {
    count = 1 + countConsecutive(forward) + countConsecutive(backward)
    if (count >= 5) {
      sequences.push(createSequence(positions))
    }
  }

  return sequences
}

function countConsecutive(row, col, dr, dc, color): number {
  // Step in direction (dr, dc)
  // Count chips of same color or corner spaces
  // Stop at empty, different color, or board edge
}
```

### Corner Space Handling
Corner spaces count as free spaces for ALL players. When detecting sequences:
- If position is corner, count it for any color
- Corners can bridge gaps in sequences

---

## Validation Rules Summary

### Card Play Validation
- ✅ Card must be in current player's hand
- ✅ Card must have at least one valid position OR be a dead card
- ✅ Two-Eyed Jack: any empty position valid
- ✅ One-Eyed Jack: any opponent chip (not in sequence) valid
- ❌ Cannot play card not in hand
- ❌ Cannot play dead card unless declaring it dead

### Chip Placement Validation
- ✅ Position must match selected card (or be valid for Jack)
- ✅ Position must be empty (or opponent chip for One-Eyed Jack)
- ❌ Cannot place on occupied position
- ❌ Cannot remove chip that's part of completed sequence
- ❌ Cannot place chip when no card selected

### Turn Validation
- ✅ Only current player can make moves
- ✅ Must complete selectCard → placeChip cycle
- ❌ Cannot skip turn
- ❌ Cannot make moves during opponent's turn

### Win Condition Validation
- ✅ Two sequences of 5 chips each
- ✅ Sequences can overlap or share positions
- ✅ Game ends immediately when second sequence formed

---

## State Management Notes

### Immutability
For future multiplayer synchronization, state updates should be:
- Immutable: Create new state objects instead of mutating
- Serializable: All state can convert to/from JSON
- Validated: State transitions checked for validity

### Event-Driven Updates
UI responds to state changes:
```
State Change → Render Update → User Input → State Change
```

This separation enables:
- Easy testing (mock state, verify rendering)
- Future network sync (send state diffs)
- Time-travel debugging (state snapshots)

---

## Future Multiplayer Considerations

This data model is designed to support future networked multiplayer:

1. **Serialization**: All entities JSON-serializable
2. **Authority**: Game State can be authoritative on one client or server
3. **Synchronization**: State diffs can be transmitted over network
4. **Validation**: Both clients validate moves (with server as authority)

For hot-seat mode, these features are not implemented but the architecture supports them.
