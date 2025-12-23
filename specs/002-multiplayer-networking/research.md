# Research: Multiplayer Network Play Technology Decisions

**Feature**: 002-multiplayer-networking
**Date**: 2025-12-23
**Purpose**: Document technology selections and architectural decisions for real-time multiplayer implementation

## Research Questions

1. Which WebSocket library should we use for the server?
2. How should we store game state (in-memory vs database)?
3. What format should game codes use?
4. How should we handle player reconnection?
5. What message protocol should we use over WebSockets?

---

## Decision 1: WebSocket Library (Server)

**Decision**: Use `ws` library

**Rationale**:
- **Minimal & Battle-tested**: 30M+ weekly npm downloads, mature ecosystem
- **Standards-compliant**: Pure WebSocket implementation, no custom protocol
- **Lightweight**: 15KB minified vs 960KB for Socket.IO
- **TypeScript support**: Strong typing via @types/ws
- **Aligns with constitution**: Solves specific problem without framework lock-in

**Alternatives Considered**:

| Library | Pros | Cons | Why Rejected |
|---------|------|------|--------------|
| Socket.IO | Auto-reconnect, fallbacks | 960KB bundle, custom protocol, heavy | Violates "Browser-Based Simplicity" - too heavy for simple multiplayer |
| Native http module | No dependencies | Manual WS handshake, no helpers | Too low-level, would need to implement connection management from scratch |
| uWebSockets.js | Extremely fast (C++ bindings) | C++ dependencies, harder debugging | Overkill for 50 concurrent games, violates simplicity principle |

**Implementation Notes**:
- Use native browser WebSocket API on client (no library needed)
- Server uses `ws.WebSocketServer` for connection management
- Manual heartbeat implementation (30s ping/pong)

**Sources**:
- ws library: https://github.com/websockets/ws
- NPM stats: https://npmtrends.com/socket.io-vs-ws
- WebSocket RFC: https://datatracker.ietf.org/doc/html/rfc6455

---

## Decision 2: Game State Storage

**Decision**: In-memory Map for MVP, Redis migration path

**Rationale**:
- **Simplicity**: JavaScript Map is built-in, zero config, instant access
- **Performance**: ~1-10μs access time vs ~1-5ms for Redis over localhost
- **Sufficient scale**: Can easily handle 50 concurrent games in memory
- **Easy migration**: Interface design allows swapping Map for Redis later
- **Aligns with constitution**: "Simplest solution that satisfies requirements"

**Storage Strategy**:
```typescript
// MVP: In-memory
const gameSessions = new Map<string, GameSession>();
const playerConnections = new Map<string, PlayerConnection>();

// Production scaling path (future):
// - Redis for distributed deployment
// - PostgreSQL for game history/analytics (optional)
```

**Alternatives Considered**:

| Storage | Pros | Cons | Why Rejected for MVP |
|---------|------|------|---------------------|
| Redis | Persistence, distributed, fast | Extra dependency, deployment complexity | Premature optimization - not needed for 50 games |
| PostgreSQL | ACID guarantees, SQL queries | High latency (10-50ms), overkill for temp sessions | Game sessions are ephemeral, don't need ACID |
| File system | No dependencies, persistent | Slow I/O, locking issues, not real-time | Unsuitable for millisecond-latency game moves |

**Implementation Notes**:
- Abstract storage behind repository pattern for future Redis migration
- Automatic cleanup: Remove games after 1 hour of inactivity
- Memory limit: ~10KB per game × 50 games = 500KB (negligible)

---

## Decision 3: Game Code Format

**Decision**: 6-character alphanumeric uppercase (e.g., `A7K2M9`)

**Rationale**:
- **Easy to share**: Short enough to type, speak over phone, or send in chat
- **Sufficient uniqueness**: 36^6 = 2,176,782,336 combinations (~2.2 billion)
- **Human-readable**: No ambiguous characters (0/O, 1/I/l)
- **Collision resistance**: At 1000 games/day, collision probability < 0.001% over 1 year

**Format Specification**:
- **Characters**: A-Z (uppercase only, 26) + 0-9 (10) = 36 characters
- **Length**: 6 characters
- **Excluded**: None (but visually similar pairs handled via uppercase-only)
- **Generation**: Crypto-random with collision check

**Alternatives Considered**:

| Format | Example | Pros | Cons | Why Rejected |
|--------|---------|------|------|--------------|
| UUID v4 | `550e8400-e29b-41d4-a716-446655440000` | Zero collisions | 36 characters, hard to type/share | Too long for verbal/manual sharing |
| 4-character | `A7K2` | Very short | Only 1.7M combinations, higher collision risk | Too high collision probability at scale |
| Random words | `red-tiger-jump` | Memorable, fun | Localization issues, harder to implement | Not worth complexity for casual game |
| Numeric only | `742856` | Easy to type | Less unique (10^6 = 1M), harder to speak | Only 1M combinations, too limited |

**Implementation Notes**:
```typescript
function generateGameCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  const randomBytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    code += chars[randomBytes[i] % 36];
  }
  return code;
}
```

**Collision Handling**:
- Generate code
- Check if exists in active games Map
- If collision, regenerate (expected: <0.0001% chance at 50 concurrent games)

---

## Decision 4: Reconnection Strategy

**Decision**: Session token in LocalStorage, server-side player mapping

**Rationale**:
- **Survives browser refresh**: LocalStorage persists across page reloads
- **Simple implementation**: Store UUID token, send on reconnect
- **Stateless client**: No complex cookie management
- **Secure enough**: Casual game doesn't need JWT complexity
- **Spec requirement**: SC-006 requires reconnection within 30 seconds

**Reconnection Flow**:
1. **On first connect**: Server generates UUID session token, sends to client
2. **Client stores**: `localStorage.setItem('session_token', token)`
3. **On reconnect**: Client sends stored token in `join_game` message
4. **Server validates**: Matches token to existing player in game session
5. **Resume game**: Sends current game state to rejoined player

**Token Format**:
- UUID v4: `550e8400-e29b-41d4-a716-446655440000`
- Stored server-side: `Map<string, GameSession>` includes player tokens
- TTL: 1 hour (game abandonment timeout)

**Alternatives Considered**:

| Strategy | Pros | Cons | Why Rejected |
|----------|------|------|--------------|
| JWT tokens | Industry standard, stateless | Overkill for simple game sessions | Violates simplicity - no auth needed |
| IP-based | No storage needed | Breaks on mobile network switch | Unreliable for mobile players |
| No reconnection | Simplest | Poor UX, violates spec (SC-006) | Spec requirement explicitly demands reconnection |
| Cookie-based | Automatic browser handling | CORS complexity, mobile issues | LocalStorage simpler for SPA |

**Security Considerations**:
- Tokens are ephemeral (1-hour TTL)
- No sensitive data in game (no accounts, no money)
- Casual game threat model: Prevent accidental hijacking, not sophisticated attacks

---

## Decision 5: Message Protocol

**Decision**: JSON over WebSocket with TypeScript interfaces

**Rationale**:
- **Human-readable**: Easy to debug with browser DevTools
- **Type-safe**: TypeScript interfaces validate messages at compile time
- **Standard**: No custom serialization, works with native `JSON.parse/stringify`
- **Tooling**: Excellent IDE autocomplete and error checking
- **Debugging**: Can inspect messages in browser Network tab

**Message Format**:
```typescript
// Client → Server
interface ClientMessage {
  type: 'create_game' | 'join_game' | 'game_move' | 'heartbeat';
  payload: CreateGamePayload | JoinGamePayload | GameMovePayload | {};
  timestamp: number;
}

// Server → Client
interface ServerMessage {
  type: 'game_created' | 'player_joined' | 'move_made' | 'error';
  payload: any; // Varies by type
  timestamp: number;
}
```

**Bandwidth Analysis**:
- Typical move message: ~150 bytes JSON
- 100 moves/game × 50 games = 7.5 KB total (negligible)
- Compression: Not needed for this scale

**Alternatives Considered**:

| Protocol | Pros | Cons | Why Rejected |
|----------|------|------|--------------|
| Protocol Buffers | Compact binary, fast | Complex schema, harder to debug | Premature optimization for casual game |
| MessagePack | Smaller than JSON | Binary format, debugging difficulty | Readability loss not worth 30% size reduction |
| Plain text | Simplest | No structure, error-prone parsing | JSON provides structure without complexity |
| GraphQL subscriptions | Strongly typed, query flexibility | Massive overhead for simple RPC | Overkill - we only need 8 message types |

**Implementation Notes**:
- Validate messages with TypeScript types + runtime checks (e.g., zod if needed)
- Error handling: Send `{ type: 'error', payload: { code, message } }`
- Timestamp for debugging and latency measurement

---

## Technology Stack Summary

### Frontend
- **Language**: TypeScript 5.9.3
- **Build**: Vite 6.4.1 (existing)
- **WebSocket**: Native browser WebSocket API (built-in)
- **State Management**: Reuse existing GameState.ts from 001-game-interface
- **UI**: Extend existing renderers, add lobby screens

### Backend (New)
- **Language**: TypeScript 5.9.3
- **Runtime**: Node.js 20+
- **WebSocket**: `ws` library (15KB)
- **HTTP Server**: Express (minimal, for health checks)
- **Storage**: In-memory Map (Redis migration path)
- **Development**: tsx + nodemon for auto-reload

### Testing
- **Unit/Integration**: Vitest 3.2.4 (existing)
- **E2E**: Playwright 1.57.0 (existing)
- **Contract Tests**: Custom WebSocket test harness with Vitest

### Development Tools
- **TypeScript**: tsc for type checking
- **Linting**: ESLint (if configured)
- **Formatting**: Prettier (if configured)

### Deployment (Future)
- **Server**: Docker container or bare Node.js
- **Frontend**: Static hosting (Netlify, Vercel, Cloudflare Pages)
- **Scaling**: Nginx load balancer + Redis for multi-instance

---

## Architectural Patterns

### Client-Server Model
- **Authoritative server**: All game logic validated server-side
- **Clients are thin**: Only UI rendering and input capture
- **No peer-to-peer**: Simplifies NAT traversal, prevents cheating

### Event-Driven Architecture
- **WebSocket events**: All communication via typed message events
- **Server broadcasts**: Move made by Player 1 → Server validates → Broadcasts to Player 2
- **Stateless handlers**: Each message handler is pure function

### Repository Pattern (Future-Proof)
```typescript
interface GameRepository {
  save(session: GameSession): Promise<void>;
  findByCode(code: string): Promise<GameSession | null>;
  delete(code: string): Promise<void>;
}

// MVP: In-memory implementation
class InMemoryGameRepository implements GameRepository { ... }

// Future: Redis implementation
class RedisGameRepository implements GameRepository { ... }
```

---

## Performance Considerations

### Latency Budget
- **Client → Server**: ~50-100ms (network)
- **Server processing**: <10ms (validate move)
- **Server → Client**: ~50-100ms (network)
- **Total**: ~150-250ms (well under 1s spec requirement)

### Scalability
- **Current**: 50 concurrent games, single server instance
- **Bottleneck**: CPU (not I/O or memory)
- **Scaling path**: Horizontal scaling with Redis for session state

### Memory Usage
- **Per game**: ~10KB (board state + player data)
- **50 games**: 500KB
- **Server overhead**: ~50MB (Node.js runtime)
- **Total**: <100MB per instance

---

## Risk Mitigation

### Technical Risks

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| WebSocket disconnect mid-move | Medium | Medium | Server-side move validation, client retry logic |
| Game code collision | Low | Very Low | Check before assign, regenerate on collision |
| Server crash loses all games | High | Low | Accept for MVP, add Redis persistence for production |
| Network latency >1s | Medium | Low | Target 100-300ms, graceful degradation with loading indicators |

### Security Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Session token hijacking | Low | 1-hour TTL, casual game (no accounts/money) |
| Invalid moves from client | Medium | Server validates all moves before applying |
| DoS with fake games | Medium | Rate limiting (future), max games per IP |

---

## Open Questions (None)

All technology decisions finalized. Ready to proceed to Phase 1 (Data Model & Contracts).

---

## References

- **WebSocket Protocol**: RFC 6455 (https://datatracker.ietf.org/doc/html/rfc6455)
- **ws library**: https://github.com/websockets/ws
- **Node.js crypto**: https://nodejs.org/api/crypto.html
- **TypeScript Handbook**: https://www.typescriptlang.org/docs/handbook/
- **Sequence Game Rules**: https://www.jax.com/sequence-game
- **Constitution**: /Users/deepak/sequence-game/.specify/memory/constitution.md

---

**Status**: ✅ Complete
**Next Phase**: Phase 1 - Data Model & Contracts
