import type { WebSocket } from 'ws';

/**
 * PlayerConnection Entity
 *
 * Represents a player's connection metadata and session information.
 * Based on data-model.md specification.
 *
 * State Transitions:
 * - connected → disconnected: WebSocket close event or heartbeat timeout (60s)
 * - disconnected → reconnecting: Player sends join_game with valid sessionToken
 * - reconnecting → connected: Server validates token and restores connection
 * - disconnected → (removed): No reconnection within 3 minutes triggers forfeit
 */

export type ConnectionStatus = 'connected' | 'disconnected' | 'reconnecting';

export interface PlayerConnection {
  sessionToken: string; // UUID v4 for reconnection
  playerName: string; // Display name chosen by player (1-20 chars)
  playerIndex: 0 | 1; // Role in game (0 = host, 1 = guest)
  connectionStatus: ConnectionStatus; // Current connection state
  websocket: WebSocket | null; // Active WebSocket connection (null when disconnected)
  lastHeartbeat: number; // Unix timestamp of last heartbeat received
  disconnectedAt: number | null; // Unix timestamp when connection lost (null when connected)
  ipAddress?: string; // Client IP (for rate limiting)
}

/**
 * Create a new PlayerConnection in connected state
 */
export function createPlayerConnection(
  sessionToken: string,
  playerName: string,
  playerIndex: 0 | 1,
  websocket: WebSocket,
  ipAddress?: string
): PlayerConnection {
  return {
    sessionToken,
    playerName,
    playerIndex,
    connectionStatus: 'connected',
    websocket,
    lastHeartbeat: Date.now(),
    disconnectedAt: null,
    ipAddress
  };
}

/**
 * Validation: Player name must be 1-20 characters, alphanumeric + spaces
 */
export function isValidPlayerName(name: string): boolean {
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 20) return false;
  return /^[a-zA-Z0-9 ]+$/.test(trimmed);
}

/**
 * Mark player as disconnected
 */
export function markDisconnected(player: PlayerConnection): PlayerConnection {
  return {
    ...player,
    connectionStatus: 'disconnected',
    websocket: null,
    disconnectedAt: Date.now()
  };
}

/**
 * Mark player as reconnecting
 */
export function markReconnecting(player: PlayerConnection): PlayerConnection {
  return {
    ...player,
    connectionStatus: 'reconnecting'
  };
}

/**
 * Mark player as connected
 */
export function markConnected(player: PlayerConnection, websocket: WebSocket): PlayerConnection {
  return {
    ...player,
    connectionStatus: 'connected',
    websocket,
    lastHeartbeat: Date.now(),
    disconnectedAt: null
  };
}

/**
 * Update last heartbeat timestamp
 */
export function updateHeartbeat(player: PlayerConnection): PlayerConnection {
  return {
    ...player,
    lastHeartbeat: Date.now()
  };
}

/**
 * Check if player has timed out (no heartbeat for 60 seconds)
 */
export function hasHeartbeatTimedOut(player: PlayerConnection): boolean {
  const TIMEOUT_MS = 60 * 1000; // 60 seconds
  const timeSinceLastHeartbeat = Date.now() - player.lastHeartbeat;
  return timeSinceLastHeartbeat > TIMEOUT_MS;
}

/**
 * Check if player has exceeded disconnect grace period (3 minutes)
 */
export function hasExceededGracePeriod(player: PlayerConnection): boolean {
  if (!player.disconnectedAt) return false;

  const GRACE_PERIOD_MS = 3 * 60 * 1000; // 3 minutes
  const timeSinceDisconnect = Date.now() - player.disconnectedAt;
  return timeSinceDisconnect > GRACE_PERIOD_MS;
}
