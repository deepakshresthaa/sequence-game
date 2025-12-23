import { describe, it, expect, beforeEach } from 'vitest';
import { SessionManager } from '../../src/game/SessionManager.js';
import { createGameSession } from '../../src/game/GameSession.js';
import { createPlayerConnection } from '../../src/game/PlayerConnection.js';
import type { GameState } from '../../src/types/messages.js';

/**
 * Unit Test: SessionManager
 *
 * Tests session management operations per data-model.md:
 * - Create session
 * - Find by code
 * - Find by token
 * - Add player to session
 * - Cleanup operations
 */

describe('SessionManager', () => {
  let manager: SessionManager;

  beforeEach(() => {
    manager = new SessionManager();
    manager.clear();
  });

  // Mock game state
  const mockGameState: GameState = {
    board: [],
    players: [
      { name: 'Alice', hand: [], sequences: 0 },
      { name: 'Bob', hand: [], sequences: 0 }
    ],
    currentTurn: 0
  };

  describe('create()', () => {
    it('should store a new game session', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);

      manager.create(session);

      expect(manager.count()).toBe(1);
    });

    it('should allow finding session by game code', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);

      manager.create(session);

      const found = manager.findByCode('A7K2M9');
      expect(found).toBeDefined();
      expect(found?.gameCode).toBe('A7K2M9');
      expect(found?.host.playerName).toBe('Alice');
    });

    it('should allow finding session by host token', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);

      manager.create(session);

      const found = manager.findByToken('token-123');
      expect(found).toBeDefined();
      expect(found?.gameCode).toBe('A7K2M9');
    });
  });

  describe('findByCode()', () => {
    it('should return undefined for non-existent code', () => {
      const found = manager.findByCode('NOTFOUND');
      expect(found).toBeUndefined();
    });

    it('should return session for existing code', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);
      manager.create(session);

      const found = manager.findByCode('A7K2M9');
      expect(found).toBeDefined();
      expect(found?.gameCode).toBe('A7K2M9');
    });
  });

  describe('findByToken()', () => {
    it('should return undefined for non-existent token', () => {
      const found = manager.findByToken('invalid-token');
      expect(found).toBeUndefined();
    });

    it('should return session for host token', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);
      manager.create(session);

      const found = manager.findByToken('token-123');
      expect(found?.gameCode).toBe('A7K2M9');
    });

    it('should return session for guest token after guest joins', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const guest = createPlayerConnection('token-456', 'Bob', 1, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);
      manager.create(session);

      manager.addPlayerToSession('A7K2M9', guest);

      const found = manager.findByToken('token-456');
      expect(found?.gameCode).toBe('A7K2M9');
    });
  });

  describe('update()', () => {
    it('should update existing session', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);
      manager.create(session);

      session.status = 'active';
      manager.update(session);

      const found = manager.findByCode('A7K2M9');
      expect(found?.status).toBe('active');
    });
  });

  describe('addPlayerToSession()', () => {
    it('should add guest to session', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const guest = createPlayerConnection('token-456', 'Bob', 1, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);
      manager.create(session);

      const updated = manager.addPlayerToSession('A7K2M9', guest);

      expect(updated).toBeDefined();
      expect(updated?.guest).toBeDefined();
      expect(updated?.guest?.playerName).toBe('Bob');
    });

    it('should return undefined for non-existent game', () => {
      const guest = createPlayerConnection('token-456', 'Bob', 1, null as any);

      const result = manager.addPlayerToSession('NOTFOUND', guest);

      expect(result).toBeUndefined();
    });

    it('should update lastActivity timestamp', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const guest = createPlayerConnection('token-456', 'Bob', 1, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);
      manager.create(session);

      const beforeTime = session.lastActivity;

      // Wait a bit
      setTimeout(() => {
        manager.addPlayerToSession('A7K2M9', guest);

        const updated = manager.findByCode('A7K2M9');
        expect(updated?.lastActivity).toBeGreaterThan(beforeTime);
      }, 10);
    });
  });

  describe('delete()', () => {
    it('should delete session and return true', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);
      manager.create(session);

      const result = manager.delete('A7K2M9');

      expect(result).toBe(true);
      expect(manager.count()).toBe(0);
      expect(manager.findByCode('A7K2M9')).toBeUndefined();
    });

    it('should return false for non-existent game', () => {
      const result = manager.delete('NOTFOUND');
      expect(result).toBe(false);
    });

    it('should remove both host and guest token mappings', () => {
      const host = createPlayerConnection('token-123', 'Alice', 0, null as any);
      const guest = createPlayerConnection('token-456', 'Bob', 1, null as any);
      const session = createGameSession('A7K2M9', host, mockGameState);
      manager.create(session);
      manager.addPlayerToSession('A7K2M9', guest);

      manager.delete('A7K2M9');

      expect(manager.findByToken('token-123')).toBeUndefined();
      expect(manager.findByToken('token-456')).toBeUndefined();
    });
  });

  describe('getAll()', () => {
    it('should return empty array initially', () => {
      expect(manager.getAll()).toEqual([]);
    });

    it('should return all sessions', () => {
      const host1 = createPlayerConnection('token-1', 'Alice', 0, null as any);
      const host2 = createPlayerConnection('token-2', 'Bob', 0, null as any);
      const session1 = createGameSession('CODE01', host1, mockGameState);
      const session2 = createGameSession('CODE02', host2, mockGameState);

      manager.create(session1);
      manager.create(session2);

      const all = manager.getAll();
      expect(all).toHaveLength(2);
    });
  });

  describe('getWaitingSessions()', () => {
    it('should return only waiting sessions', () => {
      const host1 = createPlayerConnection('token-1', 'Alice', 0, null as any);
      const host2 = createPlayerConnection('token-2', 'Bob', 0, null as any);
      const session1 = createGameSession('CODE01', host1, mockGameState);
      const session2 = createGameSession('CODE02', host2, mockGameState);

      session1.status = 'waiting';
      session2.status = 'active';

      manager.create(session1);
      manager.create(session2);

      const waiting = manager.getWaitingSessions();
      expect(waiting).toHaveLength(1);
      expect(waiting[0].gameCode).toBe('CODE01');
    });
  });

  describe('count()', () => {
    it('should return 0 initially', () => {
      expect(manager.count()).toBe(0);
    });

    it('should return correct count', () => {
      const host = createPlayerConnection('token-1', 'Alice', 0, null as any);
      const session = createGameSession('CODE01', host, mockGameState);
      manager.create(session);

      expect(manager.count()).toBe(1);
    });
  });

  describe('cleanupAbandoned()', () => {
    it('should remove sessions with no activity for 1 hour', () => {
      const host = createPlayerConnection('token-1', 'Alice', 0, null as any);
      const session = createGameSession('CODE01', host, mockGameState);

      // Set lastActivity to 2 hours ago
      session.lastActivity = Date.now() - (2 * 60 * 60 * 1000);

      manager.create(session);
      expect(manager.count()).toBe(1);

      const cleaned = manager.cleanupAbandoned();

      expect(cleaned).toBe(1);
      expect(manager.count()).toBe(0);
    });

    it('should not remove active sessions', () => {
      const host = createPlayerConnection('token-1', 'Alice', 0, null as any);
      const session = createGameSession('CODE01', host, mockGameState);

      // Recent activity
      session.lastActivity = Date.now();

      manager.create(session);

      const cleaned = manager.cleanupAbandoned();

      expect(cleaned).toBe(0);
      expect(manager.count()).toBe(1);
    });
  });

  describe('cleanupExpiredWaiting()', () => {
    it('should remove waiting games created >24 hours ago', () => {
      const host = createPlayerConnection('token-1', 'Alice', 0, null as any);
      const session = createGameSession('CODE01', host, mockGameState);

      // Set createdAt to 25 hours ago
      session.createdAt = Date.now() - (25 * 60 * 60 * 1000);
      session.status = 'waiting';

      manager.create(session);

      const cleaned = manager.cleanupExpiredWaiting();

      expect(cleaned).toBe(1);
      expect(manager.count()).toBe(0);
    });

    it('should not remove active games even if old', () => {
      const host = createPlayerConnection('token-1', 'Alice', 0, null as any);
      const session = createGameSession('CODE01', host, mockGameState);

      // Set createdAt to 25 hours ago but status is active
      session.createdAt = Date.now() - (25 * 60 * 60 * 1000);
      session.status = 'active';

      manager.create(session);

      const cleaned = manager.cleanupExpiredWaiting();

      expect(cleaned).toBe(0);
      expect(manager.count()).toBe(1);
    });
  });

  describe('clear()', () => {
    it('should remove all sessions', () => {
      const host1 = createPlayerConnection('token-1', 'Alice', 0, null as any);
      const host2 = createPlayerConnection('token-2', 'Bob', 0, null as any);
      const session1 = createGameSession('CODE01', host1, mockGameState);
      const session2 = createGameSession('CODE02', host2, mockGameState);

      manager.create(session1);
      manager.create(session2);

      expect(manager.count()).toBe(2);

      manager.clear();

      expect(manager.count()).toBe(0);
      expect(manager.getAll()).toEqual([]);
    });
  });
});
