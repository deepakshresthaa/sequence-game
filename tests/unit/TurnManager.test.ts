/**
 * Unit Tests for TurnManager Module
 * Following TDD methodology: Write tests first, then implement
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createTurnManager,
  advanceTurn,
  getCurrentPlayer,
  canPlayerAct,
  getTurnPhase,
  setTurnPhase,
  getTurnPhaseInstruction,
  type TurnManager,
  type TurnPhase,
} from '../../src/rules/TurnManager';

describe('TurnManager - Initialization', () => {
  it('should create turn manager with player 1 starting', () => {
    const turnManager = createTurnManager(2, 0);

    expect(getCurrentPlayer(turnManager)).toBe(0);
    expect(getTurnPhase(turnManager)).toBe('select-card');
  });

  it('should create turn manager with 3 players', () => {
    const turnManager = createTurnManager(3, 0);

    expect(getCurrentPlayer(turnManager)).toBe(0);
  });

  it('should allow specifying starting player', () => {
    const turnManager = createTurnManager(2, 1);

    expect(getCurrentPlayer(turnManager)).toBe(1);
  });
});

describe('TurnManager - Turn Advancement', () => {
  let turnManager: TurnManager;

  beforeEach(() => {
    turnManager = createTurnManager(2, 0);
  });

  it('should advance from player 0 to player 1', () => {
    turnManager = advanceTurn(turnManager);

    expect(getCurrentPlayer(turnManager)).toBe(1);
  });

  it('should cycle back to player 0 after player 1', () => {
    turnManager = advanceTurn(turnManager);
    turnManager = advanceTurn(turnManager);

    expect(getCurrentPlayer(turnManager)).toBe(0);
  });

  it('should reset turn phase to select-card when advancing', () => {
    turnManager = setTurnPhase(turnManager, 'place-chip');
    turnManager = advanceTurn(turnManager);

    expect(getTurnPhase(turnManager)).toBe('select-card');
  });

  it('should increment turn counter', () => {
    const initialTurns = turnManager.turnCount;
    turnManager = advanceTurn(turnManager);

    expect(turnManager.turnCount).toBe(initialTurns + 1);
  });
});

describe('TurnManager - Turn Phases', () => {
  let turnManager: TurnManager;

  beforeEach(() => {
    turnManager = createTurnManager(2, 0);
  });

  it('should start in select-card phase', () => {
    expect(getTurnPhase(turnManager)).toBe('select-card');
  });

  it('should transition to place-chip phase', () => {
    turnManager = setTurnPhase(turnManager, 'place-chip');

    expect(getTurnPhase(turnManager)).toBe('place-chip');
  });

  it('should allow game-over phase', () => {
    turnManager = setTurnPhase(turnManager, 'game-over');

    expect(getTurnPhase(turnManager)).toBe('game-over');
  });
});

describe('TurnManager - Player Action Permissions', () => {
  let turnManager: TurnManager;

  beforeEach(() => {
    turnManager = createTurnManager(2, 0);
  });

  it('should allow current player to act', () => {
    expect(canPlayerAct(turnManager, 0)).toBe(true);
  });

  it('should not allow non-current player to act', () => {
    expect(canPlayerAct(turnManager, 1)).toBe(false);
  });

  it('should not allow any player to act when game is over', () => {
    turnManager = setTurnPhase(turnManager, 'game-over');

    expect(canPlayerAct(turnManager, 0)).toBe(false);
    expect(canPlayerAct(turnManager, 1)).toBe(false);
  });

  it('should update allowed player after turn advance', () => {
    turnManager = advanceTurn(turnManager);

    expect(canPlayerAct(turnManager, 0)).toBe(false);
    expect(canPlayerAct(turnManager, 1)).toBe(true);
  });
});

describe('TurnManager - Phase Instructions', () => {
  let turnManager: TurnManager;

  beforeEach(() => {
    turnManager = createTurnManager(2, 0);
  });

  it('should provide instruction for select-card phase', () => {
    const instruction = getTurnPhaseInstruction(turnManager);
    expect(instruction).toContain('Select a card');
  });

  it('should provide instruction for place-chip phase', () => {
    turnManager = setTurnPhase(turnManager, 'place-chip');
    const instruction = getTurnPhaseInstruction(turnManager);
    expect(instruction).toContain('Place your chip');
  });

  it('should provide instruction for game-over phase', () => {
    turnManager = setTurnPhase(turnManager, 'game-over');
    const instruction = getTurnPhaseInstruction(turnManager);
    expect(instruction).toContain('Game Over');
  });
});
