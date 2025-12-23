/**
 * Error Handling Utilities
 *
 * Error codes and helper functions based on contracts/websocket-api.md
 */

export const ErrorCodes = {
  // Game-related errors
  GAME_NOT_FOUND: 'GAME_NOT_FOUND',
  GAME_FULL: 'GAME_FULL',
  GAME_ALREADY_STARTED: 'GAME_ALREADY_STARTED',

  // Permission errors
  NOT_HOST: 'NOT_HOST',
  WAITING_FOR_PLAYERS: 'WAITING_FOR_PLAYERS',
  NOT_CONNECTED: 'NOT_CONNECTED',
  NOT_YOUR_TURN: 'NOT_YOUR_TURN',

  // Validation errors
  CARD_NOT_IN_HAND: 'CARD_NOT_IN_HAND',
  INVALID_MOVE: 'INVALID_MOVE',
  INVALID_SESSION_TOKEN: 'INVALID_SESSION_TOKEN',
  INVALID_MESSAGE_FORMAT: 'INVALID_MESSAGE_FORMAT',
  UNKNOWN_MESSAGE_TYPE: 'UNKNOWN_MESSAGE_TYPE',

  // Rate limiting
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',

  // Generic errors
  SERVER_ERROR: 'SERVER_ERROR'
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

export interface GameError {
  code: ErrorCode;
  message: string;
  details?: unknown;
}

/**
 * Error message templates
 */
const ERROR_MESSAGES: Record<ErrorCode, string> = {
  GAME_NOT_FOUND: 'Game code does not exist or has expired',
  GAME_FULL: 'Game already has 2 players',
  GAME_ALREADY_STARTED: 'Cannot join game that has already started',
  NOT_HOST: 'Only the host can start the game',
  WAITING_FOR_PLAYERS: 'Cannot start game with only 1 player',
  NOT_CONNECTED: 'You are not connected to a game',
  NOT_YOUR_TURN: 'It is not your turn to make a move',
  CARD_NOT_IN_HAND: 'Card is not in your hand',
  INVALID_MOVE: 'Move violates game rules',
  INVALID_SESSION_TOKEN: 'Session token not recognized',
  INVALID_MESSAGE_FORMAT: 'Message format is invalid',
  UNKNOWN_MESSAGE_TYPE: 'Unknown message type',
  RATE_LIMIT_EXCEEDED: 'Too many requests. Please wait before trying again.',
  SERVER_ERROR: 'Internal server error occurred'
};

/**
 * Create a GameError object
 */
export function createError(code: ErrorCode, details?: unknown): GameError {
  return {
    code,
    message: ERROR_MESSAGES[code],
    details
  };
}

/**
 * Create error message payload for WebSocket
 */
export function createErrorMessage(code: ErrorCode, details?: unknown) {
  return {
    type: 'error',
    payload: createError(code, details),
    timestamp: Date.now()
  };
}

/**
 * Check if value is a GameError
 */
export function isGameError(value: unknown): value is GameError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value &&
    typeof (value as any).code === 'string' &&
    typeof (value as any).message === 'string'
  );
}
