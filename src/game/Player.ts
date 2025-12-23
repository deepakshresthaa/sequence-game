/**
 * Player Module
 * Handles player state, hand management, and sequence tracking
 */

import type { Card } from './Card';
import type { ChipColor } from '../utils/Constants';
import { PLAYER_COLORS } from '../utils/Constants';

/**
 * Player interface representing a game player
 */
export interface Player {
  id: number;
  name: string;
  color: ChipColor;
  hand: Card[];
  sequencesCompleted: number;
}

/**
 * Create a new player
 * @param id Player ID (1 or 2)
 * @param name Optional player name (defaults to "Player {id}")
 * @returns Player object
 */
export function createPlayer(id: number, name?: string): Player {
  // Assign color based on player ID (1 = blue, 2 = green)
  const color = PLAYER_COLORS[id - 1];

  return {
    id,
    name: name || `Player ${id}`,
    color,
    hand: [],
    sequencesCompleted: 0,
  };
}

/**
 * Add a card to player's hand
 * @param player Player to add card to
 * @param card Card to add
 * @returns New player object with updated hand (immutable)
 */
export function addCardToHand(player: Player, card: Card): Player {
  return {
    ...player,
    hand: [...player.hand, card],
  };
}

/**
 * Remove a card from player's hand by card ID
 * @param player Player to remove card from
 * @param cardId Card ID to remove (e.g., "hearts-A")
 * @returns New player object with updated hand (immutable)
 */
export function removeCardFromHand(player: Player, cardId: string): Player {
  const newHand = player.hand.filter(card => card.id !== cardId);

  // If card not found, return same player (no change)
  if (newHand.length === player.hand.length) {
    return player;
  }

  return {
    ...player,
    hand: newHand,
  };
}

/**
 * Increment the number of sequences completed by player
 * @param player Player to update
 * @returns New player object with incremented sequences (immutable)
 */
export function incrementSequences(player: Player): Player {
  return {
    ...player,
    sequencesCompleted: player.sequencesCompleted + 1,
  };
}
