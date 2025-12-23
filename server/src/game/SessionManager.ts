import type { GameSession } from './GameSession.js';
import type { PlayerConnection } from './PlayerConnection.js';

/**
 * SessionManager
 *
 * In-memory storage for active game sessions using JavaScript Map.
 * Provides CRUD operations and query methods for game sessions.
 *
 * Based on research.md: In-memory Map for MVP (Redis migration path for production)
 * Memory usage: ~10KB per game × 50 games = 500KB (negligible)
 */

export class SessionManager {
  private sessions: Map<string, GameSession>;
  private playerTokens: Map<string, string>; // sessionToken → gameCode lookup

  constructor() {
    this.sessions = new Map<string, GameSession>();
    this.playerTokens = new Map<string, string>();
  }

  /**
   * Create a new game session
   * @param session GameSession to store
   */
  create(session: GameSession): void {
    this.sessions.set(session.gameCode, session);
    this.playerTokens.set(session.host.sessionToken, session.gameCode);
  }

  /**
   * Find session by game code
   * @param gameCode 6-character alphanumeric code
   * @returns GameSession or undefined
   */
  findByCode(gameCode: string): GameSession | undefined {
    return this.sessions.get(gameCode);
  }

  /**
   * Find session by player session token
   * @param sessionToken UUID v4 session token
   * @returns GameSession or undefined
   */
  findByToken(sessionToken: string): GameSession | undefined {
    const gameCode = this.playerTokens.get(sessionToken);
    if (!gameCode) return undefined;
    return this.sessions.get(gameCode);
  }

  /**
   * Update an existing session
   * @param session Updated GameSession
   */
  update(session: GameSession): void {
    this.sessions.set(session.gameCode, session);
  }

  /**
   * Add guest player to a session
   * @param gameCode Game code
   * @param guest PlayerConnection for guest
   * @returns Updated GameSession or undefined if not found
   */
  addPlayerToSession(gameCode: string, guest: PlayerConnection): GameSession | undefined {
    const session = this.sessions.get(gameCode);
    if (!session) return undefined;

    session.guest = guest;
    session.lastActivity = Date.now();
    this.playerTokens.set(guest.sessionToken, gameCode);
    this.sessions.set(gameCode, session);

    return session;
  }

  /**
   * Delete a session
   * @param gameCode Game code to delete
   * @returns true if deleted, false if not found
   */
  delete(gameCode: string): boolean {
    const session = this.sessions.get(gameCode);
    if (!session) return false;

    // Remove player token mappings
    this.playerTokens.delete(session.host.sessionToken);
    if (session.guest) {
      this.playerTokens.delete(session.guest.sessionToken);
    }

    return this.sessions.delete(gameCode);
  }

  /**
   * Get all active sessions
   * @returns Array of GameSessions
   */
  getAll(): GameSession[] {
    return Array.from(this.sessions.values());
  }

  /**
   * Get sessions in waiting state (available to join)
   * @returns Array of waiting GameSessions
   */
  getWaitingSessions(): GameSession[] {
    return this.getAll().filter(session => session.status === 'waiting');
  }

  /**
   * Get active game count
   * @returns Number of sessions
   */
  count(): number {
    return this.sessions.size;
  }

  /**
   * Cleanup abandoned games (no activity for 1 hour)
   * @returns Number of sessions cleaned up
   */
  cleanupAbandoned(): number {
    const ONE_HOUR = 60 * 60 * 1000;
    const now = Date.now();
    let cleanedCount = 0;

    for (const [gameCode, session] of this.sessions.entries()) {
      const inactiveDuration = now - session.lastActivity;

      if (inactiveDuration > ONE_HOUR) {
        this.delete(gameCode);
        cleanedCount++;
      }
    }

    return cleanedCount;
  }

  /**
   * Cleanup expired waiting games (created >24 hours ago, still waiting)
   * @returns Number of sessions cleaned up
   */
  cleanupExpiredWaiting(): number {
    const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
    const now = Date.now();
    let cleanedCount = 0;

    for (const [gameCode, session] of this.sessions.entries()) {
      const age = now - session.createdAt;

      if (session.status === 'waiting' && age > TWENTY_FOUR_HOURS) {
        this.delete(gameCode);
        cleanedCount++;
      }
    }

    return cleanedCount;
  }

  /**
   * Clear all sessions (for testing)
   */
  clear(): void {
    this.sessions.clear();
    this.playerTokens.clear();
  }
}

// Singleton instance
export const sessionManager = new SessionManager();
