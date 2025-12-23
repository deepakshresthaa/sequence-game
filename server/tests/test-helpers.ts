/**
 * Test Helpers
 *
 * Utility functions for setting up test environments
 */

import { GameWebSocketServer } from '../src/network/WebSocketServer.js';
import { messageRouter } from '../src/network/MessageRouter.js';
import { sessionManager } from '../src/game/SessionManager.js';
import { gameCodeGenerator } from '../src/game/GameCodeGenerator.js';
import { handleCreateGame } from '../src/handlers/CreateGameHandler.js';
import { handleJoinGame } from '../src/handlers/JoinGameHandler.js';
import { handleStartGame } from '../src/handlers/StartGameHandler.js';
import { handleGameMove } from '../src/handlers/GameMoveHandler.js';

let portCounter = 3000;

/**
 * Start a test WebSocket server with all handlers registered
 */
export async function startServer(): Promise<GameWebSocketServer> {
  // Clear state
  sessionManager.clear();
  gameCodeGenerator.clear();
  messageRouter.clear();

  // Register all handlers
  messageRouter.register('create_game', handleCreateGame);
  messageRouter.register('join_game', handleJoinGame);
  messageRouter.register('start_game', handleStartGame);
  messageRouter.register('game_move', handleGameMove);

  // Start server on unique port
  const port = portCounter++;
  const server = new GameWebSocketServer({ port });

  // Wait for server to be ready
  await new Promise(resolve => setTimeout(resolve, 100));

  return server;
}

/**
 * Stop and clean up a test server
 */
export async function stopServer(server: GameWebSocketServer): Promise<void> {
  if (server) {
    server.close();
  }

  // Wait for cleanup
  await new Promise(resolve => setTimeout(resolve, 50));
}
