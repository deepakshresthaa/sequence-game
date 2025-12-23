/**
 * Message Types - WebSocket API Contract
 * Based on contracts/websocket-api.md
 */

// ============================================================================
// Base Message Envelope
// ============================================================================

export interface Message {
  type: string;
  payload: unknown;
  timestamp: number;
}

// ============================================================================
// Client → Server Message Types
// ============================================================================

export type ClientMessageType =
  | 'create_game'
  | 'join_game'
  | 'start_game'
  | 'game_move'
  | 'game_end'
  | 'heartbeat';

export interface ClientMessage extends Message {
  type: ClientMessageType;
}

// Create Game
export interface CreateGamePayload {
  playerName: string;
}

export interface CreateGameMessage extends ClientMessage {
  type: 'create_game';
  payload: CreateGamePayload;
}

// Join Game
export interface JoinGamePayload {
  gameCode: string;
  playerName: string;
  sessionToken?: string; // For reconnection
}

export interface JoinGameMessage extends ClientMessage {
  type: 'join_game';
  payload: JoinGamePayload;
}

// Start Game
export interface StartGamePayload {
  // Empty - no payload needed
}

export interface StartGameMessage extends ClientMessage {
  type: 'start_game';
  payload: StartGamePayload;
}

// Game Move
export interface GameMovePayload {
  moveType: 'place_chip' | 'remove_chip' | 'discard_dead';
  cardId: string;
  position?: { row: number; col: number };
}

export interface GameMoveMessage extends ClientMessage {
  type: 'game_move';
  payload: GameMovePayload;
}

// Game End
export interface GameEndPayload {
  winner: 'blue' | 'green';
  winnerPlayerIndex: 0 | 1;
}

export interface GameEndMessage extends ClientMessage {
  type: 'game_end';
  payload: GameEndPayload;
}

// Heartbeat
export interface HeartbeatPayload {
  // Empty - no payload needed
}

export interface HeartbeatMessage extends ClientMessage {
  type: 'heartbeat';
  payload: HeartbeatPayload;
}

// ============================================================================
// Server → Client Message Types
// ============================================================================

export type ServerMessageType =
  | 'game_created'
  | 'player_joined'
  | 'game_started'
  | 'move_made'
  | 'player_disconnected'
  | 'player_reconnected'
  | 'game_ended'
  | 'error';

export interface ServerMessage extends Message {
  type: ServerMessageType;
}

// Game Created
export interface GameCreatedPayload {
  gameCode: string;
  sessionToken: string;
  playerIndex: 0;
  playerName: string;
}

export interface GameCreatedMessage extends ServerMessage {
  type: 'game_created';
  payload: GameCreatedPayload;
}

// Player Joined
export interface PlayerJoinedPayload {
  playerName: string;
  opponentName: string;
  playerIndex: 0 | 1;
  sessionToken?: string; // Only sent to guest
}

export interface PlayerJoinedMessage extends ServerMessage {
  type: 'player_joined';
  payload: PlayerJoinedPayload;
}

// Game Started
export interface Cell {
  position: { row: number; col: number };
  cardId: string;
  chip: { color: 'red' | 'blue'; inSequence: boolean } | null;
}

export interface Card {
  suit: 'hearts' | 'diamonds' | 'clubs' | 'spades';
  rank: 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
  id: string;
}

export interface PlayerState {
  name: string;
  hand: Card[];
  sequences: number;
}

export interface GameState {
  board: Cell[][];
  players: PlayerState[];
  currentTurn: 0 | 1;
}

export interface GameStartedPayload {
  gameState: GameState;
  yourPlayerIndex: 0 | 1;
}

export interface GameStartedMessage extends ServerMessage {
  type: 'game_started';
  payload: GameStartedPayload;
}

// Move Made
export interface MoveDetails {
  sequenceNumber: number;
  moveType: 'place_chip' | 'remove_chip' | 'discard_dead';
  cardId: string;
  position?: { row: number; col: number };
}

export interface GameOverDetails {
  winner: 0 | 1;
  reason: 'sequences_completed' | 'forfeit';
}

export interface MoveMadePayload {
  playerIndex: 0 | 1;
  move: MoveDetails;
  gameState: GameState;
  gameOver?: GameOverDetails;
}

export interface MoveMadeMessage extends ServerMessage {
  type: 'move_made';
  payload: MoveMadePayload;
}

// Player Disconnected
export interface PlayerDisconnectedPayload {
  playerIndex: 0 | 1;
  playerName: string;
  gracePeriodSeconds: number;
}

export interface PlayerDisconnectedMessage extends ServerMessage {
  type: 'player_disconnected';
  payload: PlayerDisconnectedPayload;
}

// Player Reconnected
export interface PlayerReconnectedPayload {
  playerIndex: 0 | 1;
  playerName: string;
  gameState?: GameState; // Only sent to reconnecting player
}

export interface PlayerReconnectedMessage extends ServerMessage {
  type: 'player_reconnected';
  payload: PlayerReconnectedPayload;
}

// Game Ended
export interface GameEndedPayload {
  winner: 0 | 1;
  reason: 'sequences_completed' | 'forfeit' | 'abandoned';
  finalState: GameState;
}

export interface GameEndedMessage extends ServerMessage {
  type: 'game_ended';
  payload: GameEndedPayload;
}

// Error
export interface ErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export interface ErrorMessage extends ServerMessage {
  type: 'error';
  payload: ErrorPayload;
}

// ============================================================================
// Union Types for Type Safety
// ============================================================================

export type AnyClientMessage =
  | CreateGameMessage
  | JoinGameMessage
  | StartGameMessage
  | GameMoveMessage
  | GameEndMessage
  | HeartbeatMessage;

export type AnyServerMessage =
  | GameCreatedMessage
  | PlayerJoinedMessage
  | GameStartedMessage
  | MoveMadeMessage
  | PlayerDisconnectedMessage
  | PlayerReconnectedMessage
  | GameEndedMessage
  | ErrorMessage;
