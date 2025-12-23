import express from 'express';
import { createServer } from 'node:http';
import { GameWebSocketServer } from './network/WebSocketServer.js';
import { connectionManager } from './network/ConnectionManager.js';
import { messageRouter } from './network/MessageRouter.js';
import { sessionManager } from './game/SessionManager.js';
import { handleCreateGame } from './handlers/CreateGameHandler.js';
import { handleJoinGame } from './handlers/JoinGameHandler.js';
import { handleStartGame } from './handlers/StartGameHandler.js';
import { handleGameMove } from './handlers/GameMoveHandler.js';
import { handleGameEnd } from './handlers/GameEndHandler.js';

/**
 * Server Entry Point
 *
 * Initializes:
 * - HTTP server with health check endpoint
 * - WebSocket server for real-time game communication
 * - Connection management and message routing
 *
 * Based on quickstart.md: Backend runs on port 3000
 */

const PORT = parseInt(process.env.PORT || '3000', 10);

// Create Express app for HTTP endpoints
const app = express();
app.use(express.json());

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    connections: connectionManager.count(),
    uptime: process.uptime()
  });
});

// Debug endpoint (development only)
if (process.env.NODE_ENV !== 'production') {
  app.get('/debug/sessions', (_req, res) => {
    const sessions = sessionManager.getAll().map(session => ({
      gameCode: session.gameCode,
      status: session.status,
      host: session.host.playerName,
      guest: session.guest?.playerName || null,
      createdAt: new Date(session.createdAt).toISOString(),
      lastActivity: new Date(session.lastActivity).toISOString()
    }));

    res.json({
      total: sessions.length,
      sessions
    });
  });
}

// Create HTTP server
const httpServer = createServer(app);

// Create WebSocket server attached to HTTP server
const wsServer = new GameWebSocketServer({
  server: httpServer
});

// Register message handlers
messageRouter.register('create_game', handleCreateGame);
messageRouter.register('join_game', handleJoinGame);
messageRouter.register('start_game', handleStartGame);
messageRouter.register('game_move', handleGameMove);
messageRouter.register('game_end', handleGameEnd);

// Register WebSocket connection handler
wsServer.onConnection((ws, request) => {
  const clientIp = request.socket.remoteAddress;
  console.log(`New WebSocket connection from ${clientIp}`);

  // Setup connection event handlers
  connectionManager.setupHandlers(ws, {
    onMessage: (ws, data) => {
      // Route message to appropriate handler
      messageRouter.route(ws, data).catch((error) => {
        console.error('Message routing error:', error);
      });
    },

    onClose: (_ws) => {
      const player = connectionManager.unregister(ws);
      if (player) {
        console.log(`Player disconnected: ${player.playerName}`);
        // Disconnection handling will be implemented in DisconnectHandler (Phase 6)
      }
    },

    onError: (_ws, error) => {
      console.error('WebSocket error:', error);
    }
  });
});

// Register global error handler
wsServer.onError((error) => {
  console.error('WebSocket server error:', error);
});

// Start HTTP server (listen on all network interfaces)
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`===========================================`);
  console.log(`Sequence Game Server`);
  console.log(`===========================================`);
  console.log(`HTTP health check: http://localhost:${PORT}/health`);
  console.log(`WebSocket: ws://localhost:${PORT}`);
  console.log(`Network access: ws://0.0.0.0:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`===========================================`);
  console.log(`Registered message handlers: ${messageRouter.getRegisteredTypes().join(', ') || 'none yet'}`);
  console.log(`===========================================`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  wsServer.close(() => {
    httpServer.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
});

process.on('SIGTERM', () => {
  console.log('\nShutting down gracefully...');
  wsServer.close(() => {
    httpServer.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  });
});
