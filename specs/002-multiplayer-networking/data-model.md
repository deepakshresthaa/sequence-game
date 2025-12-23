# Data Model: Multiplayer Network Play

**Feature**: 002-multiplayer-networking
**Created**: 2025-12-23
**Purpose**: Define core entities, relationships, and state management for multiplayer game sessions

---

## Overview

The multiplayer data model extends the existing single-player game state (Board, Card, Player) with networking-specific entities for session management, player connections, and move synchronization.

**Design Principle**: Reuse existing game logic (Board.ts, Card.ts, Player.ts, GameState.ts) without modification. Add thin networking layer on top.

---

## Core Entities

### 1. GameSession

Represents an active or pending multiplayer game session on the server.

**Purpose**: Authoritative game state container that synchronizes to both clients.

**Fields**:

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `gameCode` | `string` | Yes | Unique 6-character alphanumeric identifier | Matches `/^[A-Z0-9]{6}$/` |
| `status` | `'waiting' \| 'active' \| 'completed' \| 'abandoned'` | Yes | Current game lifecycle state | Enum value only |
| `host` | `PlayerConnection` | Yes | Player who created the game | Must be first to join |
| `guest` | `PlayerConnection \| null` | No | Second player (null until joined) | Cannot join twice |
| `gameState` | `GameState` | Yes | Current board state (reused from 001-game-interface) | Valid GameState object |
| `currentTurn` | `0 \| 1` | Yes | Index of player whose turn it is | 0 (host) or 1 (guest) |
| `createdAt` | `number` | Yes | Unix timestamp (ms) when game created | `Date.now()` |
| `lastActivity` | `number` | Yes | Unix timestamp (ms) of last action | Updated on every move/event |
| `startedAt` | `number \| null` | No | Unix timestamp when game started | Null until `status = 'active'` |
| `completedAt` | `number \| null` | No | Unix timestamp when game ended | Null until `status = 'completed'` |
| `winner` | `0 \| 1 \| null` | No | Player index who won, or null | Only set when `status = 'completed'` |

**State Transitions**:

```text
waiting → active: Host clicks "Start Game" with both players present
active → completed: Player achieves 2 sequences (win) or opponent forfeits
active → abandoned: No activity for 1 hour
waiting → abandoned: No guest joins within 24 hours
```

**Validation Rules**:

- `gameCode` must be unique across all active sessions
- `guest` cannot be set until `status = 'waiting'`
- `startedAt` can only be set once when transitioning to `active`
- `winner` can only be set when `status = 'completed'`
- `lastActivity` must be updated on every state change

**TypeScript Interface**:

```typescript
interface GameSession {
  gameCode: string;
  status: 'waiting' | 'active' | 'completed' | 'abandoned';
  host: PlayerConnection;
  guest: PlayerConnection | null;
  gameState: GameState;
  currentTurn: 0 | 1;
  createdAt: number;
  lastActivity: number;
  startedAt: number | null;
  completedAt: number | null;
  winner: 0 | 1 | null;
}
```

---

### 2. PlayerConnection

Represents a player's connection metadata and session information.

**Purpose**: Track WebSocket connection state and enable reconnection via session tokens.

**Fields**:

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `sessionToken` | `string` | Yes | UUID v4 for reconnection | Matches UUID v4 format |
| `playerName` | `string` | Yes | Display name chosen by player | 1-20 characters, alphanumeric + spaces |
| `playerIndex` | `0 \| 1` | Yes | Role in game (0 = host, 1 = guest) | 0 or 1 only |
| `connectionStatus` | `'connected' \| 'disconnected' \| 'reconnecting'` | Yes | Current connection state | Enum value only |
| `websocket` | `WebSocket \| null` | No | Active WebSocket connection | Null when disconnected |
| `lastHeartbeat` | `number` | Yes | Unix timestamp of last heartbeat received | Updated every 30s |
| `disconnectedAt` | `number \| null` | No | Unix timestamp when connection lost | Null when connected |
| `ipAddress` | `string` | No | Client IP (for rate limiting) | Valid IPv4/IPv6 |

**State Transitions**:

```text
connected → disconnected: WebSocket close event or heartbeat timeout (60s)
disconnected → reconnecting: Player sends join_game with valid sessionToken
reconnecting → connected: Server validates token and restores connection
disconnected → (removed): No reconnection within 3 minutes triggers forfeit
```

**Validation Rules**:

- `sessionToken` must be globally unique and cryptographically random (UUID v4)
- `playerName` must be non-empty and trimmed of whitespace
- `lastHeartbeat` must be updated every time a heartbeat message is received
- `websocket` must be null when `connectionStatus = 'disconnected'`
- `disconnectedAt` must be set when transitioning to `disconnected` state

**TypeScript Interface**:

```typescript
interface PlayerConnection {
  sessionToken: string;
  playerName: string;
  playerIndex: 0 | 1;
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting';
  websocket: WebSocket | null;
  lastHeartbeat: number;
  disconnectedAt: number | null;
  ipAddress?: string;
}
```

---

### 3. GameMove

Represents a single game action (place chip, remove chip, discard dead card).

**Purpose**: Atomic move representation for validation, synchronization, and ordering.

**Fields**:

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `sequenceNumber` | `number` | Yes | Auto-incrementing move counter per game | Starts at 1, increments by 1 |
| `playerIndex` | `0 \| 1` | Yes | Player who made the move | Must match current turn |
| `moveType` | `'place_chip' \| 'remove_chip' \| 'discard_dead'` | Yes | Type of action | Enum value only |
| `cardId` | `string` | Yes | Card used for this move | Must be in player's hand |
| `position` | `{ row: number; col: number } \| null` | No | Board position (null for discard) | Valid board coordinates (0-9) |
| `timestamp` | `number` | Yes | Unix timestamp (ms) when move made | `Date.now()` |

**Move Types**:

1. **place_chip**: Standard move placing own chip on board
   - `position` required, must be valid empty space matching card
   - `cardId` must not be One-Eyed Jack or Two-Eyed Jack

2. **remove_chip**: One-Eyed Jack removing opponent's chip
   - `position` required, must contain opponent's chip (not in sequence)
   - `cardId` must be One-Eyed Jack (`JH` or `JS`)

3. **discard_dead**: Discard dead card and draw new one
   - `position` null (no board action)
   - `cardId` must be a card where both board positions are occupied

**Validation Rules**:

- `sequenceNumber` must be unique within a game session and strictly incrementing
- `playerIndex` must match `GameSession.currentTurn` at time of move
- `cardId` must exist in the player's hand before move execution
- For `place_chip` and `remove_chip`: `position` must be valid board coordinates
- For `discard_dead`: `position` must be null
- Server must validate move against current `GameState` before applying

**TypeScript Interface**:

```typescript
interface GameMove {
  sequenceNumber: number;
  playerIndex: 0 | 1;
  moveType: 'place_chip' | 'remove_chip' | 'discard_dead';
  cardId: string;
  position: { row: number; col: number } | null;
  timestamp: number;
}
```

---

## Entity Relationships

### Diagram

```text
┌─────────────────────────────────────────────────┐
│              GameSession                        │
│  - gameCode: string                             │
│  - status: 'waiting' | 'active' | ...           │
│  - gameState: GameState (from 001)              │
│  - currentTurn: 0 | 1                           │
│  - createdAt: number                            │
│  - lastActivity: number                         │
│  - winner: 0 | 1 | null                         │
└──────────────┬──────────────┬───────────────────┘
               │              │
               │ 1:1          │ 0..1:1
               │ host         │ guest
               ▼              ▼
     ┌──────────────────────────────────┐
     │     PlayerConnection             │
     │  - sessionToken: string          │
     │  - playerName: string            │
     │  - playerIndex: 0 | 1            │
     │  - connectionStatus: ...         │
     │  - websocket: WebSocket | null   │
     │  - lastHeartbeat: number         │
     └──────────────────────────────────┘
                    │
                    │ 1:N (not persisted)
                    │ makes
                    ▼
     ┌──────────────────────────────────┐
     │         GameMove                 │
     │  - sequenceNumber: number        │
     │  - playerIndex: 0 | 1            │
     │  - moveType: 'place_chip' | ...  │
     │  - cardId: string                │
     │  - position: {row, col} | null   │
     │  - timestamp: number             │
     └──────────────────────────────────┘
```

### Relationships

1. **GameSession → PlayerConnection (host)**: 1:1 required
   - Every game session must have exactly one host
   - Host is the first player to create the game
   - Host's `playerIndex` is always `0`

2. **GameSession → PlayerConnection (guest)**: 0..1:1 optional
   - Game session can have zero guests (waiting state)
   - Guest joins via game code, becomes `playerIndex = 1`
   - Once guest joins, field is immutable until game ends

3. **PlayerConnection → GameMove**: 1:N transient
   - Each move is associated with a player via `playerIndex`
   - Moves are not persisted long-term (only during game session)
   - Server validates each move against current `GameSession.gameState`

---

## State Management

### Server-Side Storage (MVP)

**Implementation**: In-memory JavaScript `Map`

```typescript
const gameSessions = new Map<string, GameSession>();
const playerTokens = new Map<string, string>(); // sessionToken → gameCode lookup
```

**Lifecycle**:

1. **Game Creation**: Add new GameSession to `gameSessions` Map with status `'waiting'`
2. **Player Join**: Update GameSession.guest, add token to `playerTokens` Map
3. **Move Execution**: Mutate GameSession.gameState, increment turn, update lastActivity
4. **Game Completion**: Set status to `'completed'`, mark winner
5. **Cleanup**: Remove from Map after 24 hours or 1 hour of inactivity

**Scalability Path**: Repository pattern abstracts storage, allowing future migration to Redis without client code changes.

---

### Client-Side State Synchronization

**LocalStorage**:
- `session_token`: UUID for reconnection (set on first join)
- `game_code`: Current game code (for quick rejoin)
- `player_name`: User's chosen name

**In-Memory (React/Vue/plain JS state)**:
- Full `GameState` object (synchronized from server)
- `connectionStatus`: 'connected' | 'disconnected' | 'reconnecting'
- `opponentName`: Other player's display name
- `isMyTurn`: Boolean derived from `currentTurn` and `playerIndex`

**Synchronization Flow**:

1. **Initial Sync**: Server sends full `GameState` on `game_started` event
2. **Incremental Updates**: Server sends `GameMove` on `move_made` event
3. **Client Applies Move**: Client updates local `GameState` by replaying move
4. **Validation**: Client validates move before applying (defensive programming)

---

## Data Validation

### Server-Side Validation (Authoritative)

**All moves must pass validation before being applied**:

1. **Turn Validation**: `GameMove.playerIndex === GameSession.currentTurn`
2. **Hand Validation**: `cardId` exists in `Player.hand`
3. **Board Validation**: Move is legal according to game rules (MoveValidator from 001)
4. **State Validation**: Game is in `active` state (not waiting/completed/abandoned)

**Invalid moves**:
- Send `error` message to client with rejection reason
- Do NOT update game state
- Do NOT switch turn

### Client-Side Validation (Optimistic UI)

**Optional pre-checks before sending move to server**:

1. Validate it's the player's turn (prevent out-of-turn attempts)
2. Validate card is in hand (prevent phantom card plays)
3. Validate position is legal (prevent invalid board clicks)

**Purpose**: Improve UX by showing errors immediately, but server has final authority.

---

## Example Data Flow

### Creating and Joining a Game

```typescript
// Step 1: Player 1 creates game
const gameSession: GameSession = {
  gameCode: 'A7K2M9',
  status: 'waiting',
  host: {
    sessionToken: '550e8400-e29b-41d4-a716-446655440000',
    playerName: 'Alice',
    playerIndex: 0,
    connectionStatus: 'connected',
    websocket: ws1,
    lastHeartbeat: Date.now(),
    disconnectedAt: null
  },
  guest: null,
  gameState: initializeGame(['Alice', 'Waiting...']),
  currentTurn: 0,
  createdAt: Date.now(),
  lastActivity: Date.now(),
  startedAt: null,
  completedAt: null,
  winner: null
};

gameSessions.set('A7K2M9', gameSession);

// Step 2: Player 2 joins game
gameSession.guest = {
  sessionToken: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
  playerName: 'Bob',
  playerIndex: 1,
  connectionStatus: 'connected',
  websocket: ws2,
  lastHeartbeat: Date.now(),
  disconnectedAt: null
};

gameSession.lastActivity = Date.now();

// Step 3: Host starts game
gameSession.status = 'active';
gameSession.startedAt = Date.now();
gameSession.gameState = initializeGame(['Alice', 'Bob']);
```

### Making a Move

```typescript
// Player 1 places chip using "7H"
const move: GameMove = {
  sequenceNumber: 1,
  playerIndex: 0,
  moveType: 'place_chip',
  cardId: '7H',
  position: { row: 3, col: 4 },
  timestamp: Date.now()
};

// Server validates
if (move.playerIndex !== gameSession.currentTurn) {
  sendError(ws1, 'Not your turn');
  return;
}

if (!gameSession.host.hand.some(c => c.id === '7H')) {
  sendError(ws1, 'Card not in hand');
  return;
}

if (!isValidMove(gameSession.gameState, move.position, move.cardId)) {
  sendError(ws1, 'Invalid move');
  return;
}

// Apply move
gameSession.gameState = applyMove(gameSession.gameState, move);
gameSession.currentTurn = 1; // Switch to guest
gameSession.lastActivity = Date.now();

// Broadcast to both players
broadcast(gameSession, {
  type: 'move_made',
  payload: move,
  timestamp: Date.now()
});
```

---

## Performance Considerations

### Memory Usage (50 concurrent games)

- **GameSession**: ~8KB per session (board state + metadata)
- **PlayerConnection**: ~1KB per connection (×2 per game = 2KB)
- **Total per game**: ~10KB
- **50 games**: 500KB

**Conclusion**: In-memory storage is negligible for target scale.

### Network Bandwidth

- **Typical move message**: ~150 bytes JSON
- **Full game state**: ~8KB (only sent on initial sync/reconnect)
- **100 moves per game**: 15KB per game
- **50 games**: 750KB total (spread over game duration)

**Conclusion**: Bandwidth is not a bottleneck.

---

## Migration Path to Persistent Storage

**When to migrate**:
- Need to support >100 concurrent games
- Need to scale horizontally (multiple server instances)
- Need to persist games across server restarts

**Migration Strategy**:

1. Define repository interface:
```typescript
interface GameRepository {
  save(session: GameSession): Promise<void>;
  findByCode(code: string): Promise<GameSession | null>;
  delete(code: string): Promise<void>;
  findByToken(token: string): Promise<GameSession | null>;
}
```

2. Implement Redis adapter:
```typescript
class RedisGameRepository implements GameRepository {
  async save(session: GameSession): Promise<void> {
    await redis.setex(
      `game:${session.gameCode}`,
      3600, // 1 hour TTL
      JSON.stringify(session)
    );
  }
  // ... other methods
}
```

3. Swap implementation without changing business logic:
```typescript
// Before: const gameSessions = new Map<string, GameSession>();
// After: const gameRepo = new RedisGameRepository(redisClient);
```

---

## Summary

This data model extends the existing single-player Sequence game with three core entities:

1. **GameSession**: Authoritative game state container with lifecycle management
2. **PlayerConnection**: WebSocket connection tracking with reconnection support
3. **GameMove**: Atomic move representation for validation and synchronization

All game logic (Board, Card, Player, MoveValidator) is reused from 001-game-interface without modification. The multiplayer layer adds thin networking state on top.

**Key Design Decisions**:
- Server is authoritative (prevents cheating, ensures consistency)
- In-memory storage for MVP (scales to 50 games, easy Redis migration)
- Session tokens enable reconnection (stored in LocalStorage)
- Move sequence numbers ensure ordering (handle network latency)

**Next Steps**: Define WebSocket API contracts (messages, events, error codes) in [contracts/websocket-api.md](./contracts/websocket-api.md)
