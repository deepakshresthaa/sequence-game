# WebSocket API Contract: Multiplayer Network Play

**Feature**: 002-multiplayer-networking
**Created**: 2025-12-23
**Purpose**: Define complete WebSocket message protocol for client-server communication

---

## Overview

This document specifies the WebSocket API contract between the game client (browser) and game server (Node.js). All messages use JSON format over standard WebSocket protocol (RFC 6455).

**Connection URL**: `ws://localhost:3000` (development) or `wss://your-domain.com` (production)

**Message Format**: All messages follow a standard envelope:

```typescript
interface Message {
  type: string;           // Message type (see below)
  payload: any;           // Type-specific payload
  timestamp: number;      // Unix timestamp (ms)
}
```

---

## Client → Server Messages

### 1. create_game

Creates a new game session and returns a unique game code.

**When**: Player clicks "Create Game" button on main menu.

**Payload**:
```typescript
interface CreateGamePayload {
  playerName: string;     // Host's display name (1-20 chars)
}
```

**Example**:
```json
{
  "type": "create_game",
  "payload": {
    "playerName": "Alice"
  },
  "timestamp": 1703376000000
}
```

**Server Response**: `game_created` or `error`

**Validation**:
- `playerName` must be 1-20 characters, alphanumeric + spaces only
- Trimmed of leading/trailing whitespace

---

### 2. join_game

Joins an existing game session using a game code.

**When**: Player enters game code and clicks "Join Game" button.

**Payload**:
```typescript
interface JoinGamePayload {
  gameCode: string;           // 6-character alphanumeric code
  playerName: string;         // Guest's display name (1-20 chars)
  sessionToken?: string;      // Optional: for reconnection
}
```

**Example**:
```json
{
  "type": "join_game",
  "payload": {
    "gameCode": "A7K2M9",
    "playerName": "Bob",
    "sessionToken": "550e8400-e29b-41d4-a716-446655440000"
  },
  "timestamp": 1703376010000
}
```

**Server Response**: `player_joined` or `error`

**Validation**:
- `gameCode` must match `/^[A-Z0-9]{6}$/`
- `playerName` must be 1-20 characters, alphanumeric + spaces only
- If `sessionToken` provided, must match existing player in this game (reconnection)

**Error Cases**:
- Game code not found: `error` with code `GAME_NOT_FOUND`
- Game already full: `error` with code `GAME_FULL`
- Game already started: `error` with code `GAME_ALREADY_STARTED`
- Invalid session token: `error` with code `INVALID_SESSION_TOKEN`

---

### 3. start_game

Host starts the game once both players have joined.

**When**: Host clicks "Start Game" button in waiting room.

**Payload**:
```typescript
interface StartGamePayload {
  // Empty - no payload needed
}
```

**Example**:
```json
{
  "type": "start_game",
  "payload": {},
  "timestamp": 1703376020000
}
```

**Server Response**: `game_started` (to both players) or `error`

**Validation**:
- Only host can start game (guest receives `error` with code `NOT_HOST`)
- Both players must be present (`error` with code `WAITING_FOR_PLAYERS`)
- Game must be in `waiting` status (`error` with code `GAME_ALREADY_STARTED`)

---

### 4. game_move

Player makes a move (place chip, remove chip, discard dead card).

**When**: Player clicks a board position or discard button during their turn.

**Payload**:
```typescript
interface GameMovePayload {
  moveType: 'place_chip' | 'remove_chip' | 'discard_dead';
  cardId: string;                               // Card used
  position?: { row: number; col: number };      // Board position (omit for discard)
}
```

**Example (place chip)**:
```json
{
  "type": "game_move",
  "payload": {
    "moveType": "place_chip",
    "cardId": "7H",
    "position": { "row": 3, "col": 4 }
  },
  "timestamp": 1703376030000
}
```

**Example (discard dead card)**:
```json
{
  "type": "game_move",
  "payload": {
    "moveType": "discard_dead",
    "cardId": "QD"
  },
  "timestamp": 1703376040000
}
```

**Server Response**: `move_made` (to both players) or `error`

**Validation**:
- Player must be connected (`error` with code `NOT_CONNECTED`)
- Must be player's turn (`error` with code `NOT_YOUR_TURN`)
- Card must be in player's hand (`error` with code `CARD_NOT_IN_HAND`)
- Move must be valid per game rules (`error` with code `INVALID_MOVE`)
- For `place_chip`/`remove_chip`: position required and valid (0-9)
- For `discard_dead`: position must be omitted

---

### 5. heartbeat

Keep-alive ping to maintain connection and detect disconnects.

**When**: Automatically sent every 30 seconds by client.

**Payload**:
```typescript
interface HeartbeatPayload {
  // Empty - no payload needed
}
```

**Example**:
```json
{
  "type": "heartbeat",
  "payload": {},
  "timestamp": 1703376050000
}
```

**Server Response**: No explicit response (updates `lastHeartbeat` timestamp internally)

**Timeout**: If server doesn't receive heartbeat for 60 seconds, mark player as disconnected.

---

## Server → Client Messages

### 1. game_created

Sent to host after successfully creating a game session.

**Payload**:
```typescript
interface GameCreatedPayload {
  gameCode: string;           // Unique 6-character code
  sessionToken: string;       // UUID for reconnection
  playerIndex: 0;             // Host is always player 0
  playerName: string;         // Echoed back for confirmation
}
```

**Example**:
```json
{
  "type": "game_created",
  "payload": {
    "gameCode": "A7K2M9",
    "sessionToken": "550e8400-e29b-41d4-a716-446655440000",
    "playerIndex": 0,
    "playerName": "Alice"
  },
  "timestamp": 1703376000500
}
```

**Client Action**:
- Store `sessionToken` in LocalStorage
- Store `gameCode` in LocalStorage
- Display game code to user
- Show waiting room UI

---

### 2. player_joined

Sent to both players when guest joins the game.

**Payload**:
```typescript
interface PlayerJoinedPayload {
  playerName: string;         // Guest's name (sent to host)
  opponentName: string;       // Host's name (sent to guest)
  playerIndex: 0 | 1;         // Guest is always player 1
  sessionToken?: string;      // Only sent to guest (for reconnection)
}
```

**Example (to host)**:
```json
{
  "type": "player_joined",
  "payload": {
    "playerName": "Bob",
    "opponentName": "Alice",
    "playerIndex": 0
  },
  "timestamp": 1703376010500
}
```

**Example (to guest)**:
```json
{
  "type": "player_joined",
  "payload": {
    "playerName": "Bob",
    "opponentName": "Alice",
    "playerIndex": 1,
    "sessionToken": "6ba7b810-9dad-11d1-80b4-00c04fd430c8"
  },
  "timestamp": 1703376010500
}
```

**Client Action**:
- Guest: Store `sessionToken` in LocalStorage
- Host: Show "Start Game" button
- Both: Display opponent's name

---

### 3. game_started

Sent to both players when host starts the game.

**Payload**:
```typescript
interface GameStartedPayload {
  gameState: {
    board: Cell[][];                    // 10x10 board state
    players: PlayerState[];             // Both players' data
    currentTurn: 0 | 1;                 // Whose turn it is
    deck: Card[];                       // Remaining deck (hidden from clients)
  };
  yourPlayerIndex: 0 | 1;              // Which player this client is
}

interface Cell {
  position: { row: number; col: number };
  cardId: string;
  chip: { color: 'red' | 'blue'; inSequence: boolean } | null;
}

interface PlayerState {
  name: string;
  hand: Card[];
  sequences: number;
}
```

**Example**:
```json
{
  "type": "game_started",
  "payload": {
    "gameState": {
      "board": [ /* 10x10 array of cells */ ],
      "players": [
        {
          "name": "Alice",
          "hand": [ /* 7 cards */ ],
          "sequences": 0
        },
        {
          "name": "Bob",
          "hand": [ /* 7 cards */ ],
          "sequences": 0
        }
      ],
      "currentTurn": 0
    },
    "yourPlayerIndex": 0
  },
  "timestamp": 1703376020500
}
```

**Client Action**:
- Initialize local `GameState` from payload
- Render game board and cards
- Enable/disable controls based on `currentTurn`

---

### 4. move_made

Sent to both players after a valid move is executed.

**Payload**:
```typescript
interface MoveMadePayload {
  playerIndex: 0 | 1;                           // Who made the move
  move: {
    sequenceNumber: number;                     // Move counter
    moveType: 'place_chip' | 'remove_chip' | 'discard_dead';
    cardId: string;                             // Card used
    position?: { row: number; col: number };    // Board position (if applicable)
  };
  gameState: {
    board: Cell[][];                            // Updated board state
    players: PlayerState[];                     // Updated player hands
    currentTurn: 0 | 1;                         // Next player's turn
  };
  gameOver?: {
    winner: 0 | 1;                              // If game ended
    reason: 'sequences_completed' | 'forfeit';  // Why game ended
  };
}
```

**Example (place chip)**:
```json
{
  "type": "move_made",
  "payload": {
    "playerIndex": 0,
    "move": {
      "sequenceNumber": 1,
      "moveType": "place_chip",
      "cardId": "7H",
      "position": { "row": 3, "col": 4 }
    },
    "gameState": {
      "board": [ /* updated board */ ],
      "players": [ /* updated hands */ ],
      "currentTurn": 1
    }
  },
  "timestamp": 1703376030500
}
```

**Example (game over)**:
```json
{
  "type": "move_made",
  "payload": {
    "playerIndex": 0,
    "move": { /* last move */ },
    "gameState": { /* final state */ },
    "gameOver": {
      "winner": 0,
      "reason": "sequences_completed"
    }
  },
  "timestamp": 1703376100000
}
```

**Client Action**:
- Apply move to local `GameState`
- Re-render board and hands
- Switch turn indicator
- If `gameOver`: Display win/loss message

---

### 5. player_disconnected

Sent to connected player when opponent loses connection.

**Payload**:
```typescript
interface PlayerDisconnectedPayload {
  playerIndex: 0 | 1;                   // Who disconnected
  playerName: string;                   // Disconnected player's name
  gracePeriodSeconds: number;           // Time until forfeit (180)
}
```

**Example**:
```json
{
  "type": "player_disconnected",
  "payload": {
    "playerIndex": 1,
    "playerName": "Bob",
    "gracePeriodSeconds": 180
  },
  "timestamp": 1703376040000
}
```

**Client Action**:
- Display "Opponent disconnected" message
- Show countdown timer (3 minutes)
- Disable move controls (game paused)

---

### 6. player_reconnected

Sent to both players when disconnected player successfully reconnects.

**Payload**:
```typescript
interface PlayerReconnectedPayload {
  playerIndex: 0 | 1;                   // Who reconnected
  playerName: string;                   // Reconnected player's name
  gameState?: {                          // Full state (sent to reconnecting player only)
    board: Cell[][];
    players: PlayerState[];
    currentTurn: 0 | 1;
  };
}
```

**Example (to other player)**:
```json
{
  "type": "player_reconnected",
  "payload": {
    "playerIndex": 1,
    "playerName": "Bob"
  },
  "timestamp": 1703376050000
}
```

**Example (to reconnecting player)**:
```json
{
  "type": "player_reconnected",
  "payload": {
    "playerIndex": 1,
    "playerName": "Bob",
    "gameState": {
      "board": [ /* current board */ ],
      "players": [ /* current players */ ],
      "currentTurn": 0
    }
  },
  "timestamp": 1703376050000
}
```

**Client Action**:
- Remove "Opponent disconnected" message
- Re-enable move controls (if your turn)
- Reconnecting player: Sync local state to server state

---

### 7. game_ended

Sent to both players when game ends (win, forfeit, or abandonment).

**Payload**:
```typescript
interface GameEndedPayload {
  winner: 0 | 1;                                // Winning player index
  reason: 'sequences_completed' | 'forfeit' | 'abandoned';
  finalState: {
    board: Cell[][];
    players: PlayerState[];
  };
}
```

**Example**:
```json
{
  "type": "game_ended",
  "payload": {
    "winner": 0,
    "reason": "forfeit",
    "finalState": {
      "board": [ /* final board */ ],
      "players": [ /* final players */ ]
    }
  },
  "timestamp": 1703376200000
}
```

**Client Action**:
- Display win/loss message
- Show final board state
- Offer "Play Again" or "Return to Menu" options
- Clear `sessionToken` from LocalStorage (game over)

---

### 8. error

Sent when a client request fails validation or encounters an error.

**Payload**:
```typescript
interface ErrorPayload {
  code: string;                 // Error code (see Error Codes section)
  message: string;              // Human-readable error message
  details?: any;                // Optional additional context
}
```

**Example**:
```json
{
  "type": "error",
  "payload": {
    "code": "NOT_YOUR_TURN",
    "message": "It is not your turn to make a move",
    "details": {
      "currentTurn": 1,
      "yourPlayerIndex": 0
    }
  },
  "timestamp": 1703376030100
}
```

**Client Action**:
- Display error message to user
- Do not update local game state
- Log error details for debugging

---

## Error Codes

Standard error codes for the `error` message type:

| Code | Description | Triggering Action |
|------|-------------|-------------------|
| `GAME_NOT_FOUND` | Game code does not exist or expired | join_game with invalid code |
| `GAME_FULL` | Game already has 2 players | join_game when guest already present |
| `GAME_ALREADY_STARTED` | Cannot join game in progress | join_game after game started |
| `NOT_HOST` | Only host can start game | start_game sent by guest |
| `WAITING_FOR_PLAYERS` | Cannot start with only 1 player | start_game before guest joins |
| `NOT_CONNECTED` | Player is not connected to a game | game_move when not in active game |
| `NOT_YOUR_TURN` | Move attempted during opponent's turn | game_move when `currentTurn !== playerIndex` |
| `CARD_NOT_IN_HAND` | Card used is not in player's hand | game_move with invalid cardId |
| `INVALID_MOVE` | Move violates game rules | game_move that fails validation |
| `INVALID_SESSION_TOKEN` | Session token not recognized | join_game with bad reconnection token |
| `SERVER_ERROR` | Internal server error | Any message (rare) |

---

## Connection Lifecycle

### Initial Connection

```text
Client                          Server
  |                               |
  |--- WebSocket Connect -------->|
  |<-- Connection Established ----|
  |                               |
  |--- create_game -------------->|
  |<-- game_created --------------|
  |                               |
```

### Game Flow

```text
Client 1 (Host)                Server                Client 2 (Guest)
     |                            |                         |
     |--- create_game ----------->|                         |
     |<-- game_created -----------|                         |
     |                            |<--- join_game ----------|
     |<-- player_joined ----------|--- player_joined ------>|
     |                            |                         |
     |--- start_game ------------>|                         |
     |<-- game_started -----------|--- game_started ------->|
     |                            |                         |
     |--- game_move ------------->|                         |
     |<-- move_made --------------|--- move_made ---------->|
     |                            |                         |
     |                            |<--- game_move ----------|
     |<-- move_made --------------|--- move_made ---------->|
     |                            |                         |
     |          ... (game continues) ...                    |
     |                            |                         |
     |--- game_move (wins) ------>|                         |
     |<-- move_made (gameOver) ---|--- move_made (gameOver) |
     |<-- game_ended -------------|--- game_ended --------->|
```

### Disconnection and Reconnection

```text
Client 1                       Server                Client 2
     |                            |                         |
     |   (connection lost)        |                         |
     |                            |--- player_disconnected >|
     |                            |    (3 min grace period) |
     |                            |                         |
     |--- WebSocket Reconnect --->|                         |
     |--- join_game (token) ----->|                         |
     |<-- player_reconnected -----|--- player_reconnected ->|
     |                            |                         |
```

### Timeout and Forfeit

```text
Client 1                       Server                Client 2
     |                            |                         |
     |   (connection lost)        |                         |
     |                            |--- player_disconnected >|
     |                            |    (3 min timer starts) |
     |                            |                         |
     |   (3 minutes pass)         |                         |
     |                            |                         |
     |                            |--- game_ended (forfeit) |
     |                            |         winner: Client 2 |
```

---

## Rate Limiting

To prevent abuse, the server enforces rate limits:

| Action | Limit | Window |
|--------|-------|--------|
| `create_game` | 5 per IP | 1 minute |
| `join_game` | 10 per IP | 1 minute |
| `game_move` | 100 per connection | 1 minute |
| WebSocket connections | 5 per IP | 1 minute |

**Exceeded Rate Limit Response**:
```json
{
  "type": "error",
  "payload": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please wait before trying again.",
    "details": {
      "retryAfter": 30
    }
  },
  "timestamp": 1703376000000
}
```

---

## Testing Contract Compliance

### Contract Test Checklist

**Server Tests** (using `ws` library + Vitest):
- [ ] Server accepts WebSocket connections on `/`
- [ ] Server rejects connections with invalid protocols
- [ ] `create_game` returns `game_created` with valid gameCode
- [ ] `join_game` with valid code returns `player_joined`
- [ ] `join_game` with invalid code returns `error` (GAME_NOT_FOUND)
- [ ] `start_game` by host sends `game_started` to both players
- [ ] `start_game` by guest returns `error` (NOT_HOST)
- [ ] `game_move` during turn applies move and broadcasts `move_made`
- [ ] `game_move` out of turn returns `error` (NOT_YOUR_TURN)
- [ ] `heartbeat` updates lastHeartbeat timestamp
- [ ] Missing heartbeat for 60s triggers `player_disconnected`
- [ ] `join_game` with valid token after disconnect sends `player_reconnected`
- [ ] 3 minutes without reconnection sends `game_ended` (forfeit)

**Client Tests** (using Playwright E2E):
- [ ] Can create game and receive game code
- [ ] Can join game with valid code in second browser window
- [ ] Host can start game once both players joined
- [ ] Moves synchronize between both clients within 1 second
- [ ] Disconnecting client triggers "Opponent disconnected" message
- [ ] Reconnecting within 3 minutes resumes game
- [ ] Game over displays final state to both players

### Example Contract Test (Vitest)

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import WebSocket from 'ws';

describe('WebSocket API Contract', () => {
  let server: WebSocketServer;
  let client: WebSocket;

  beforeEach(async () => {
    server = startTestServer(); // Helper to start server on random port
    client = new WebSocket(`ws://localhost:${server.port}`);
    await waitForConnection(client);
  });

  afterEach(() => {
    client.close();
    server.close();
  });

  it('create_game returns game_created with gameCode', async () => {
    const request = {
      type: 'create_game',
      payload: { playerName: 'Alice' },
      timestamp: Date.now()
    };

    client.send(JSON.stringify(request));

    const response = await waitForMessage(client);
    const message = JSON.parse(response);

    expect(message.type).toBe('game_created');
    expect(message.payload.gameCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(message.payload.sessionToken).toBeDefined();
    expect(message.payload.playerIndex).toBe(0);
    expect(message.payload.playerName).toBe('Alice');
  });

  it('join_game with invalid code returns error', async () => {
    const request = {
      type: 'join_game',
      payload: { gameCode: 'INVALID', playerName: 'Bob' },
      timestamp: Date.now()
    };

    client.send(JSON.stringify(request));

    const response = await waitForMessage(client);
    const message = JSON.parse(response);

    expect(message.type).toBe('error');
    expect(message.payload.code).toBe('GAME_NOT_FOUND');
  });

  // ... more tests
});
```

---

## Summary

This WebSocket API contract defines 13 message types:

**Client → Server** (5 messages):
1. `create_game`: Create new game session
2. `join_game`: Join existing game
3. `start_game`: Begin gameplay
4. `game_move`: Execute move
5. `heartbeat`: Keep-alive ping

**Server → Client** (8 messages):
1. `game_created`: Game creation confirmed
2. `player_joined`: Opponent joined
3. `game_started`: Game began
4. `move_made`: Move synchronized
5. `player_disconnected`: Opponent lost connection
6. `player_reconnected`: Opponent back online
7. `game_ended`: Game over
8. `error`: Request failed

All messages use JSON format with standard envelope (`type`, `payload`, `timestamp`). Server validates all moves and maintains authoritative game state. Clients apply moves optimistically but defer to server state on conflict.

**Next Steps**: Create quickstart guide for local development setup in [quickstart.md](../quickstart.md)
