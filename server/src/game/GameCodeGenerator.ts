import crypto from 'node:crypto';

/**
 * GameCodeGenerator
 *
 * Generates unique 6-character alphanumeric game codes.
 * Format: A-Z (uppercase) + 0-9 (36 characters)
 * Length: 6 characters
 * Total combinations: 36^6 = 2,176,782,336 (~2.2 billion)
 *
 * Based on research.md decision for game code format.
 */

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CODE_LENGTH = 6;

export class GameCodeGenerator {
  private existingCodes: Set<string>;

  constructor() {
    this.existingCodes = new Set<string>();
  }

  /**
   * Generate a unique 6-character alphanumeric code
   * Uses crypto.randomBytes for cryptographically secure random generation
   * Checks for collisions against existing codes
   *
   * @returns Unique game code (e.g., "A7K2M9")
   */
  generate(): string {
    let code: string;
    let attempts = 0;
    const MAX_ATTEMPTS = 10;

    do {
      code = this.generateRandom();
      attempts++;

      if (attempts > MAX_ATTEMPTS) {
        throw new Error('Failed to generate unique game code after maximum attempts');
      }
    } while (this.existingCodes.has(code));

    this.existingCodes.add(code);
    return code;
  }

  /**
   * Generate a random 6-character code without collision checking
   * @private
   */
  private generateRandom(): string {
    const randomBytes = crypto.randomBytes(CODE_LENGTH);
    let code = '';

    for (let i = 0; i < CODE_LENGTH; i++) {
      const index = randomBytes[i] % CHARS.length;
      code += CHARS[index];
    }

    return code;
  }

  /**
   * Mark a code as used (for existing game sessions on startup)
   * @param code Game code to mark as used
   */
  markAsUsed(code: string): void {
    if (!this.isValidFormat(code)) {
      throw new Error(`Invalid game code format: ${code}`);
    }
    this.existingCodes.add(code);
  }

  /**
   * Release a code back to the pool (when game ends)
   * @param code Game code to release
   */
  release(code: string): void {
    this.existingCodes.delete(code);
  }

  /**
   * Check if code is in valid format
   * @param code Code to validate
   * @returns true if format is valid
   */
  isValidFormat(code: string): boolean {
    const regex = /^[A-Z0-9]{6}$/;
    return regex.test(code);
  }

  /**
   * Get number of active codes
   * @returns Number of codes currently in use
   */
  getActiveCount(): number {
    return this.existingCodes.size;
  }

  /**
   * Clear all codes (for testing)
   */
  clear(): void {
    this.existingCodes.clear();
  }
}

// Singleton instance
export const gameCodeGenerator = new GameCodeGenerator();
