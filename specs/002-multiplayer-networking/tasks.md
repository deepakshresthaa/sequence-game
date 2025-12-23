# Tasks: Multiplayer Network Play

**Input**: Design documents from `/specs/002-multiplayer-networking/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/websocket-api.md, quickstart.md

**Tests**: Test tasks are included following TDD approach as per constitution principle III.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Backend**: `server/src/`, `server/tests/`
- **Frontend**: `src/`, `tests/`
- Two separate codebases with distinct package.json files

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure for both backend and frontend

- [x] T001 Create server directory structure per plan.md (server/src/{game,network,handlers}, server/tests/{unit,integration,contract})
- [x] T002 Initialize backend Node.js project in server/ with TypeScript 5.9.3, ws, express dependencies
- [x] T003 Initialize backend tsconfig.json in server/ with ES2020+ target and strict mode
- [x] T004 [P] Create backend package.json scripts in server/ (dev: tsx watch, test: vitest, build: tsc)
- [x] T005 [P] Verify frontend dependencies support network layer (no new deps needed, native WebSocket)
- [x] T006 [P] Configure backend linting/formatting to match frontend (ESLint + Prettier if configured)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T007 Create TypeScript interfaces for Message envelope in server/src/types/messages.ts
- [x] T008 [P] Create GameCodeGenerator utility in server/src/game/GameCodeGenerator.ts (6-char alphanumeric, collision checking)
- [x] T009 [P] Create SessionManager for in-memory Map storage in server/src/game/SessionManager.ts
- [x] T010 [P] Create WebSocketServer setup in server/src/network/WebSocketServer.ts (ws library, port 3000)
- [x] T011 [P] Create ConnectionManager for client lifecycle in server/src/network/ConnectionManager.ts
- [x] T012 [P] Create MessageRouter to dispatch events in server/src/network/MessageRouter.ts
- [x] T013 Create server entry point in server/src/server.ts (HTTP health check + WebSocket server)
- [x] T014 [P] Create WebSocketClient wrapper in src/network/WebSocketClient.ts (native browser WebSocket)
- [x] T015 [P] Create GameClient high-level API in src/network/GameClient.ts (create/join/move methods)
- [x] T016 Create error handling utilities in server/src/utils/errors.ts (error codes from contracts)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Create and Host a Game (Priority: P1) 🎯 MVP

**Goal**: Player can create a new game session, receive a unique game code, and see a waiting room

**Independent Test**: Player clicks "Create Game", receives 6-character code, waiting room shows "Waiting for opponent"

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T017 [P] [US1] Contract test for create_game message in server/tests/contract/create-game.test.ts
- [x] T018 [P] [US1] Unit test for GameCodeGenerator in server/tests/unit/GameCodeGenerator.test.ts
- [x] T019 [P] [US1] Unit test for SessionManager.createSession in server/tests/unit/SessionManager.test.ts
- [x] T020 [US1] Integration test for full game creation flow in server/tests/integration/game-creation.test.ts

### Implementation for User Story 1

- [x] T021 [P] [US1] Create GameSession entity in server/src/game/GameSession.ts (per data-model.md)
- [x] T022 [P] [US1] Create PlayerConnection entity in server/src/game/PlayerConnection.ts (per data-model.md)
- [x] T023 [US1] Implement CreateGameHandler in server/src/handlers/CreateGameHandler.ts (validate, generate code, create session)
- [x] T024 [US1] Wire CreateGameHandler to MessageRouter in server/src/network/MessageRouter.ts
- [x] T025 [US1] Add create_game client method to GameClient in src/network/GameClient.ts
- [x] T026 [P] [US1] Create LobbyScreen UI component in src/ui/LobbyScreen.ts (Create Game button)
- [x] T027 [P] [US1] Create WaitingRoom UI component in src/ui/WaitingRoom.ts (show game code, player names)
- [x] T028 [US1] Integrate LobbyScreen into main.ts (show on app load)
- [x] T029 [US1] Store sessionToken in LocalStorage on game_created event in src/network/GameClient.ts
- [x] T030 [US1] Add E2E test for create game flow in tests/e2e/create-game.spec.ts

**Checkpoint**: At this point, User Story 1 should be fully functional - player can create game and see waiting room

---

## Phase 4: User Story 2 - Join an Existing Game (Priority: P1)

**Goal**: Player can join a game using a 6-character code and see waiting room with host

**Independent Test**: Player enters valid game code, clicks "Join Game", sees waiting room with host's name

### Tests for User Story 2

- [ ] T031 [P] [US2] Contract test for join_game message in server/tests/contract/join-game.test.ts
- [ ] T032 [P] [US2] Unit test for SessionManager.addPlayerToSession in server/tests/unit/SessionManager.test.ts
- [ ] T033 [US2] Integration test for join game flow in server/tests/integration/game-join.test.ts

### Implementation for User Story 2

- [ ] T034 [US2] Implement JoinGameHandler in server/src/handlers/JoinGameHandler.ts (validate code, add guest, broadcast player_joined)
- [ ] T035 [US2] Wire JoinGameHandler to MessageRouter in server/src/network/MessageRouter.ts
- [ ] T036 [US2] Add join_game client method to GameClient in src/network/GameClient.ts
- [ ] T037 [US2] Add "Join Game" UI to LobbyScreen in src/ui/LobbyScreen.ts (input for code, join button)
- [ ] T038 [US2] Handle player_joined event in GameClient to update WaitingRoom in src/network/GameClient.ts
- [ ] T039 [US2] Update WaitingRoom to show opponent name and "Start Game" button (host only) in src/ui/WaitingRoom.ts
- [ ] T040 [US2] Store sessionToken in LocalStorage on player_joined event in src/network/GameClient.ts
- [ ] T041 [US2] Add error handling for invalid codes (GAME_NOT_FOUND, GAME_FULL, GAME_ALREADY_STARTED) in src/network/GameClient.ts
- [x] T042 [US2] Add E2E test for join game flow in tests/e2e/join-game.spec.ts

**Checkpoint**: At this point, User Stories 1 AND 2 should both work - two players can connect to waiting room

---

## Phase 5: User Story 3 - Start and Play a Networked Game (Priority: P1)

**Goal**: Host can start game, both players see synchronized board, moves sync in real-time (<1s)

**Independent Test**: Host starts game, both players can take turns, all moves appear on both boards within 1 second

### Tests for User Story 3

- [x] T043 [P] [US3] Contract test for start_game message in server/tests/contract/start-game.test.ts
- [x] T044 [P] [US3] Contract test for game_move message in server/tests/contract/game-move.test.ts
- [ ] T045 [P] [US3] Unit test for GameSession.applyMove in server/tests/unit/GameSession.test.ts
- [ ] T046 [US3] Integration test for full game play with moves in server/tests/integration/multiplayer-game.test.ts

### Implementation for User Story 3

- [x] T047 [P] [US3] Create GameMove entity in server/src/game/GameMove.ts (per data-model.md)
- [x] T048 [US3] Implement StartGameHandler in server/src/handlers/StartGameHandler.ts (validate host, initialize game, broadcast game_started)
- [x] T049 [US3] Wire StartGameHandler to MessageRouter in server/src/network/MessageRouter.ts
- [x] T050 [US3] Implement GameMoveHandler in server/src/handlers/GameMoveHandler.ts (validate turn, validate move via MoveValidator, apply move, broadcast move_made)
- [x] T051 [US3] Wire GameMoveHandler to MessageRouter in server/src/network/MessageRouter.ts
- [x] T052 [US3] Add start_game client method to GameClient in src/network/GameClient.ts
- [x] T053 [US3] Add game_move client method to GameClient in src/network/GameClient.ts
- [ ] T054 [US3] Create SyncManager to reconcile server state in src/network/SyncManager.ts (handle game_started, move_made events)
- [x] T055 [US3] Update main.ts to handle game_started event (hide waiting room, show game board)
- [x] T056 [US3] Wire BoardRenderer click events to GameClient.makeMove in main.ts (only if player's turn)
- [x] T057 [US3] Wire CardHandRenderer click events to GameClient.makeMove in main.ts (only if player's turn)
- [x] T058 [US3] Update turn indicator UI to show current player in main.ts
- [x] T059 [US3] Handle move_made event to update local GameState in src/network/SyncManager.ts
- [ ] T060 [US3] Handle game_ended event to show win/loss message in main.ts
- [ ] T061 [US3] Add error handling for NOT_YOUR_TURN, INVALID_MOVE, CARD_NOT_IN_HAND in src/network/GameClient.ts
- [ ] T062 [US3] Add E2E test for full multiplayer game in tests/e2e/multiplayer-game.spec.ts (two browser windows)

**Checkpoint**: At this point, full multiplayer gameplay works - MVP is complete (US1 + US2 + US3)

---

## Phase 6: User Story 4 - Reconnect to Interrupted Game (Priority: P2)

**Goal**: Player who loses connection can reconnect using game code + session token and resume playing

**Independent Test**: Player disconnects mid-game, closes browser, reopens, enters game code, rejoins with preserved state

### Tests for User Story 4

- [ ] T063 [P] [US4] Contract test for reconnection flow (join_game with sessionToken) in server/tests/contract/reconnection.test.ts
- [ ] T064 [P] [US4] Unit test for SessionManager.reconnectPlayer in server/tests/unit/SessionManager.test.ts
- [ ] T065 [US4] Integration test for disconnect/reconnect in server/tests/integration/reconnection.test.ts

### Implementation for User Story 4

- [ ] T066 [US4] Implement DisconnectHandler in server/src/handlers/DisconnectHandler.ts (mark disconnectedAt, broadcast player_disconnected, start 3-min timer)
- [ ] T067 [US4] Wire DisconnectHandler to WebSocket 'close' event in server/src/network/ConnectionManager.ts
- [ ] T068 [US4] Extend JoinGameHandler to support reconnection via sessionToken in server/src/handlers/JoinGameHandler.ts
- [ ] T069 [US4] Implement forfeit logic after 3 minutes in server/src/handlers/DisconnectHandler.ts (broadcast game_ended with reason: forfeit)
- [ ] T070 [US4] Implement game abandonment cleanup (1-hour inactivity) in server/src/game/SessionManager.ts
- [ ] T071 [US4] Create ConnectionIndicator UI component in src/ui/ConnectionIndicator.ts (show connected/disconnected status)
- [ ] T072 [US4] Handle player_disconnected event to show "Opponent disconnected" message in src/network/GameClient.ts
- [ ] T073 [US4] Handle player_reconnected event to remove disconnection message in src/network/GameClient.ts
- [ ] T074 [US4] Add automatic reconnection logic on WebSocket 'close' event in src/network/WebSocketClient.ts
- [ ] T075 [US4] Retrieve sessionToken from LocalStorage on reconnection attempt in src/network/GameClient.ts
- [ ] T076 [US4] Sync full game state on player_reconnected event in src/network/SyncManager.ts
- [ ] T077 [US4] Add E2E test for reconnection flow in tests/e2e/reconnection.spec.ts (simulate disconnect + reconnect)

**Checkpoint**: At this point, reconnection works - players can survive network interruptions

---

## Phase 7: User Story 5 - View Active Games List (Priority: P3)

**Goal**: Players can browse available games without needing a specific code

**Independent Test**: Player clicks "Browse Games", sees list of waiting games with host names, can join directly

### Tests for User Story 5

- [ ] T078 [P] [US5] Contract test for list_games message in server/tests/contract/list-games.test.ts
- [ ] T079 [US5] Integration test for browsing games in server/tests/integration/game-list.test.ts

### Implementation for User Story 5

- [ ] T080 [US5] Add list_games message type to contracts in server/src/types/messages.ts
- [ ] T081 [US5] Implement ListGamesHandler in server/src/handlers/ListGamesHandler.ts (return waiting games with metadata)
- [ ] T082 [US5] Wire ListGamesHandler to MessageRouter in server/src/network/MessageRouter.ts
- [ ] T083 [US5] Add list_games client method to GameClient in src/network/GameClient.ts
- [ ] T084 [US5] Add "Browse Games" button to LobbyScreen in src/ui/LobbyScreen.ts
- [ ] T085 [US5] Create GamesList UI component in src/ui/GamesList.ts (table of available games)
- [ ] T086 [US5] Add join button for each game in GamesList that calls GameClient.joinGame in src/ui/GamesList.ts
- [ ] T087 [US5] Add auto-refresh every 5 seconds for games list in src/ui/GamesList.ts
- [ ] T088 [US5] Add E2E test for browse games flow in tests/e2e/browse-games.spec.ts

**Checkpoint**: All user stories are now complete - full feature set implemented

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T089 [P] Add heartbeat implementation (30s interval) in src/network/GameClient.ts
- [ ] T090 [P] Add heartbeat handler (update lastHeartbeat) in server/src/handlers/HeartbeatHandler.ts
- [ ] T091 [P] Add heartbeat timeout detection (60s) in server/src/network/ConnectionManager.ts
- [ ] T092 [P] Add rate limiting for create_game (5/min per IP) in server/src/middleware/rateLimiter.ts
- [ ] T093 [P] Add rate limiting for join_game (10/min per IP) in server/src/middleware/rateLimiter.ts
- [ ] T094 [P] Add logging for all server events in server/src/utils/logger.ts
- [ ] T095 [P] Add performance monitoring (measure move latency) in src/network/GameClient.ts
- [ ] T096 [P] Update .gitignore with server/ patterns (node_modules, dist, .env*) in .gitignore
- [ ] T097 [P] Create server README with quickstart instructions in server/README.md
- [ ] T098 [P] Add TypeScript type checking script to backend package.json in server/package.json
- [ ] T099 [P] Verify all 183+ existing tests still pass with `npm run test`
- [ ] T100 [P] Run backend tests with `cd server && npm run test`
- [ ] T101 [P] Run E2E tests with `npm run test:e2e`
- [ ] T102 Validate quickstart.md instructions by following them step-by-step
- [ ] T103 [P] Add version checking on connection (reject version mismatch) in server/src/handlers/CreateGameHandler.ts
- [ ] T104 [P] Add connection status indicator always visible in UI in src/ui/ConnectionIndicator.ts
- [ ] T105 Code cleanup: Remove console.logs, add proper error messages across all files
- [ ] T106 [P] Performance test: Verify 50 concurrent games work without degradation
- [ ] T107 Security review: Validate all user inputs, prevent injection attacks in all handlers

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - User Story 1 (P1): Create/Host - No dependencies on other stories
  - User Story 2 (P1): Join Game - No dependencies, but typically tested with US1
  - User Story 3 (P1): Play Game - Requires US1 + US2 for testing (host + guest needed)
  - User Story 4 (P2): Reconnection - Extends US3, but independently testable
  - User Story 5 (P3): Browse Games - Extends US1, but independently testable
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - Integrates with US1 for testing
- **User Story 3 (P1)**: Requires US1 + US2 to be testable (need 2 players) but implementation is independent
- **User Story 4 (P2)**: Can start after US3 - Extends gameplay with reconnection
- **User Story 5 (P3)**: Can start after US2 - Extends join flow with browsing

### Within Each User Story

- Tests MUST be written and FAIL before implementation (TDD)
- Entities before handlers
- Handlers before client methods
- Client methods before UI components
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- Phase 1 Setup: T003-T006 can run in parallel
- Phase 2 Foundational: T008-T012, T014-T015 can run in parallel
- User Story 1: T017-T019, T021-T022, T026-T027 can run in parallel
- User Story 2: T031-T032 can run in parallel
- User Story 3: T043-T046, T047 can run in parallel
- User Story 4: T063-T064 can run in parallel
- User Story 5: T078 can run in parallel
- Phase 8 Polish: Most tasks (T089-T107) can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Contract test for create_game message in server/tests/contract/create-game.test.ts"
Task: "Unit test for GameCodeGenerator in server/tests/unit/GameCodeGenerator.test.ts"
Task: "Unit test for SessionManager.createSession in server/tests/unit/SessionManager.test.ts"

# Launch all entities for User Story 1 together:
Task: "Create GameSession entity in server/src/game/GameSession.ts"
Task: "Create PlayerConnection entity in server/src/game/PlayerConnection.ts"

# Launch all UI components for User Story 1 together:
Task: "Create LobbyScreen UI component in src/ui/LobbyScreen.ts"
Task: "Create WaitingRoom UI component in src/ui/WaitingRoom.ts"
```

---

## Parallel Example: User Story 3

```bash
# Launch all tests for User Story 3 together:
Task: "Contract test for start_game message in server/tests/contract/start-game.test.ts"
Task: "Contract test for game_move message in server/tests/contract/game-move.test.ts"
Task: "Unit test for GameSession.applyMove in server/tests/unit/GameSession.test.ts"
```

---

## Implementation Strategy

### MVP First (User Stories 1-3 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Create/Host)
4. Complete Phase 4: User Story 2 (Join)
5. Complete Phase 5: User Story 3 (Play)
6. **STOP and VALIDATE**: Test full multiplayer game with 2 browser windows
7. Deploy/demo if ready - **This is the MVP!**

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Can create games but not join yet
3. Add User Story 2 → Test independently → Can create and join, waiting rooms work
4. Add User Story 3 → Test independently → Full gameplay works (MVP!)
5. Add User Story 4 → Test independently → Reconnection works
6. Add User Story 5 → Test independently → Game browsing works
7. Add Polish → Test all stories → Production ready

### Parallel Team Strategy

With multiple developers after Foundational phase completes:

1. Team completes Setup + Foundational together (T001-T016)
2. Once Foundational is done, split work:
   - **Developer A**: User Story 1 (T017-T030)
   - **Developer B**: User Story 2 (T031-T042) - but needs US1 for testing
   - **Developer C**: User Story 4 (T063-T077) - can prep while US3 completes
3. Synchronize after US1+US2 complete to test US3 together (needs 2 players)
4. Continue with US4 and US5 in parallel

---

## Notes

- [P] tasks = different files, no dependencies, can run in parallel
- [Story] label maps task to specific user story for traceability
- Each user story should be independently testable (except US3 needs US1+US2 for testing)
- Tests follow TDD: Write test, ensure it FAILS, implement, ensure it PASSES
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Backend and frontend have separate test suites that can run in parallel
- Use two terminal windows: one for backend (cd server && npm run dev), one for frontend (npm run dev)
- Use two browser windows for testing multiplayer interactions
