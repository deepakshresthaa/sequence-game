# Quick Start: Multiplayer Network Play Development

**Feature**: 002-multiplayer-networking
**Created**: 2025-12-23
**Purpose**: Step-by-step guide for local development and testing

---

## Prerequisites

### Required Software

- **Node.js**: v20.x or higher ([download](https://nodejs.org/))
- **npm**: v9.x or higher (included with Node.js)
- **Git**: Latest version ([download](https://git-scm.com/))
- **Modern Browser**: Chrome, Firefox, Safari, or Edge (latest 2 versions)

### Verify Installation

```bash
node --version    # Should show v20.x.x or higher
npm --version     # Should show v9.x.x or higher
git --version     # Should show v2.x.x or higher
```

---

## Project Structure

After implementation, the project will have this structure:

```text
sequence-game/
├── server/                    # NEW: Backend server
│   ├── src/
│   │   ├── game/             # Game session management
│   │   ├── network/          # WebSocket server
│   │   ├── handlers/         # Message handlers
│   │   └── server.ts         # Entry point
│   ├── tests/                # Server tests
│   ├── package.json
│   └── tsconfig.json
│
├── src/                      # Existing frontend (extended)
│   ├── game/                 # Existing game logic (reused)
│   ├── network/              # NEW: Client networking
│   ├── ui/                   # Existing UI (extended)
│   └── main.ts
│
├── tests/                    # Existing tests (extended)
└── package.json              # Root package.json
```

---

## Setup Instructions

### Step 1: Clone and Navigate

```bash
# If not already in the project directory
cd /Users/deepak/sequence-game

# Verify you're on the correct branch
git branch --show-current    # Should show "002-multiplayer-networking"
```

### Step 2: Install Frontend Dependencies

```bash
# From project root
npm install

# Expected output: All dependencies installed successfully
```

### Step 3: Install Backend Dependencies

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Expected dependencies:
# - ws (WebSocket library)
# - express (HTTP server)
# - typescript (TypeScript compiler)
# - tsx (TypeScript execution)
# - @types/node, @types/ws (TypeScript types)
# - vitest (testing framework)

# Return to project root
cd ..
```

### Step 4: Verify Installation

```bash
# From project root
npm run test          # Run frontend tests (should pass 183+ tests)

cd server
npm run test          # Run backend tests (will be added during implementation)
cd ..
```

---

## Development Workflow

### Option 1: Manual Start (Recommended for Development)

**Terminal 1 - Backend Server**:
```bash
cd server
npm run dev

# Expected output:
# > tsx watch src/server.ts
# WebSocket server listening on port 3000
# HTTP health check available at http://localhost:3000/health
```

**Terminal 2 - Frontend Dev Server**:
```bash
# From project root
npm run dev

# Expected output:
# > vite
# VITE v6.4.1  ready in XXX ms
# ➜  Local:   http://localhost:5173/
# ➜  Network: use --host to expose
```

**Testing Multiplayer**:
1. Open browser to `http://localhost:5173/`
2. Open **second browser window** (or incognito) to `http://localhost:5173/`
3. In first window: Click "Create Game" → Note game code
4. In second window: Click "Join Game" → Enter game code
5. In first window: Click "Start Game"
6. Play game with real-time synchronization!

---

### Option 2: Automated Start (Coming Soon)

```bash
# From project root
npm run dev:all       # Starts both backend and frontend concurrently

# Uses concurrently package to run both servers in one terminal
```

---

## Testing

### Unit Tests

**Frontend Tests**:
```bash
# From project root
npm run test

# Run specific test file
npm run test -- tests/unit/network/GameClient.test.ts

# Run with coverage
npm run test:coverage
```

**Backend Tests**:
```bash
cd server
npm run test

# Run specific test file
npm run test -- tests/unit/GameSession.test.ts

# Run contract tests
npm run test -- tests/contract/websocket-api.test.ts
```

### Integration Tests

```bash
# From project root
npm run test:integration

# Expected: Tests that verify frontend-backend communication
```

### E2E Tests (Playwright)

```bash
# From project root
npm run test:e2e

# Expected: Browser automation tests for multiplayer scenarios
# - Create and join game flow
# - Full multiplayer game with moves
# - Disconnect and reconnect scenarios
```

---

## Connecting to the Backend

### Frontend Configuration

**Development** (automatic):
- Frontend connects to `ws://localhost:3000` by default
- No configuration needed

**Production** (manual):
- Create `.env` file in project root:
```env
VITE_WS_URL=wss://your-production-domain.com
```

- Frontend reads from `import.meta.env.VITE_WS_URL`

### CORS Configuration

Backend allows all origins in development:
```typescript
// server/src/server.ts
const wss = new WebSocketServer({
  port: 3000,
  // Development: allow all origins
  verifyClient: (info) => true
});
```

Production should restrict origins:
```typescript
// Production configuration
const ALLOWED_ORIGINS = ['https://your-frontend-domain.com'];

verifyClient: (info) => {
  const origin = info.origin || info.req.headers.origin;
  return ALLOWED_ORIGINS.includes(origin);
}
```

---

## Debugging

### Backend Debugging

**Enable Verbose Logging**:
```bash
# server/.env
DEBUG=true
LOG_LEVEL=debug
```

**Inspect WebSocket Messages**:
```typescript
// server/src/network/WebSocketServer.ts
ws.on('message', (data) => {
  console.log('[DEBUG] Received:', data.toString());
  // ... handle message
});

ws.send(JSON.stringify(message));
console.log('[DEBUG] Sent:', message);
```

**View Active Game Sessions**:
```bash
# HTTP endpoint (development only)
curl http://localhost:3000/debug/sessions

# Response: JSON list of all active GameSession objects
```

### Frontend Debugging

**Browser DevTools Network Tab**:
1. Open DevTools (F12)
2. Go to "Network" tab
3. Filter by "WS" (WebSocket)
4. Click WebSocket connection
5. View "Messages" sub-tab to see all sent/received messages

**Console Logging**:
```typescript
// src/network/GameClient.ts
this.ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('[WS] Received:', message);
  // ... handle message
};
```

**Redux DevTools** (if using state management):
- Install Redux DevTools browser extension
- Track all state changes in real-time

---

## Common Issues

### Issue 1: "Cannot connect to WebSocket server"

**Symptoms**: Frontend shows connection error, cannot create/join games

**Solutions**:
1. Verify backend is running: `curl http://localhost:3000/health` should return `{"status":"ok"}`
2. Check backend logs for errors
3. Verify port 3000 is not in use: `lsof -i :3000` (macOS/Linux) or `netstat -ano | findstr :3000` (Windows)
4. Restart backend: `cd server && npm run dev`

---

### Issue 2: "Move not synchronized"

**Symptoms**: Player 1 makes move, Player 2 doesn't see it

**Solutions**:
1. Open browser DevTools Network tab on both clients
2. Verify WebSocket connection is "Open" (green dot)
3. Check that `move_made` message is sent from server
4. Verify no JavaScript errors in console
5. Check that both clients have same `gameCode`

---

### Issue 3: "Game code not found"

**Symptoms**: Player 2 enters game code but gets error

**Solutions**:
1. Verify game code is correct (case-sensitive, 6 characters)
2. Check if game was created successfully (Player 1 should see waiting room)
3. Backend logs should show `create_game` and `join_game` events
4. Verify game hasn't been abandoned (24-hour timeout)

---

### Issue 4: "Tests failing after changes"

**Symptoms**: `npm run test` shows failures

**Solutions**:
1. Read test error messages carefully
2. Check TypeScript compilation: `npm run typecheck`
3. Verify imports are correct (common issue after file moves)
4. Run tests in watch mode: `npm run test -- --watch`
5. Run specific failing test: `npm run test -- path/to/test.test.ts`

---

### Issue 5: "Port already in use"

**Symptoms**: Backend fails to start with `EADDRINUSE` error

**Solutions**:

**macOS/Linux**:
```bash
# Find process using port 3000
lsof -i :3000

# Kill process by PID
kill -9 <PID>
```

**Windows**:
```bash
# Find process using port 3000
netstat -ano | findstr :3000

# Kill process by PID
taskkill /PID <PID> /F
```

**Alternative**: Change backend port in `server/src/server.ts`:
```typescript
const PORT = process.env.PORT || 3001; // Changed from 3000
```

And update frontend connection:
```typescript
// src/network/GameClient.ts
const WS_URL = 'ws://localhost:3001'; // Match new port
```

---

## Development Tips

### Hot Reload

- **Frontend**: Vite automatically reloads on file changes
- **Backend**: `tsx watch` automatically restarts server on file changes
- **Game state**: WebSocket reconnection logic should preserve game state

### Multiple Clients Testing

**Option 1: Multiple Browser Windows**
- Open 2 regular windows side-by-side
- Easier to debug (shared DevTools)

**Option 2: Regular + Incognito**
- Separate sessions, separate LocalStorage
- More realistic testing

**Option 3: Different Browsers**
- Test cross-browser compatibility
- Chrome + Firefox recommended

### Rapid Iteration

**Test-Driven Development**:
```bash
# Terminal 1: Watch mode for tests
npm run test -- --watch

# Terminal 2: Make code changes
# Tests automatically re-run on save
```

**Backend + Frontend Together**:
```bash
# Install concurrently (optional)
npm install --save-dev concurrently

# Add to package.json scripts:
"dev:all": "concurrently \"cd server && npm run dev\" \"npm run dev\""

# Run with:
npm run dev:all
```

---

## Performance Monitoring

### Latency Measurement

**Client-side timing**:
```typescript
// src/network/GameClient.ts
const startTime = Date.now();

this.ws.send(JSON.stringify(message));

this.ws.onmessage = (event) => {
  const latency = Date.now() - startTime;
  console.log(`[PERF] Move latency: ${latency}ms`);
};
```

**Target latencies** (from spec):
- Move synchronization: <1 second (target: 100-300ms)
- Game creation: <3 seconds
- Reconnection: <30 seconds

### Memory Monitoring

**Backend**:
```bash
# Monitor Node.js memory usage
node --expose-gc server/src/server.ts

# In code:
console.log('Memory:', process.memoryUsage());
```

**Frontend**:
```javascript
// In browser console
console.log('Memory:', performance.memory);
```

---

## Next Steps After Setup

1. **Verify existing game works**: Play hot-seat mode to ensure 001-game-interface still works
2. **Review contracts**: Read [contracts/websocket-api.md](./contracts/websocket-api.md) for message protocol
3. **Review data model**: Read [data-model.md](./data-model.md) for entity definitions
4. **Run `/speckit.tasks`**: Generate implementation task breakdown
5. **Start implementing**: Follow TDD approach (tests first, then code)

---

## Additional Resources

- **WebSocket Protocol**: [RFC 6455](https://datatracker.ietf.org/doc/html/rfc6455)
- **ws Library Docs**: [github.com/websockets/ws](https://github.com/websockets/ws)
- **Vite Guide**: [vitejs.dev/guide](https://vitejs.dev/guide/)
- **Vitest Docs**: [vitest.dev](https://vitest.dev/)
- **TypeScript Handbook**: [typescriptlang.org/docs](https://www.typescriptlang.org/docs/)

---

## Support

**Issues or Questions?**
- Check [plan.md](./plan.md) for architecture overview
- Review [spec.md](./spec.md) for requirements
- Check git history for implementation examples
- File issue in project repository

---

**Status**: ✅ Phase 1 Documentation Complete
**Next Phase**: Run `/speckit.tasks` to generate implementation task breakdown
