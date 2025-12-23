# sequence-game Development Guidelines

Auto-generated from all feature plans. Last updated: 2025-12-22

## Active Technologies
- TypeScript 5.9.3 (frontend + backend) (002-multiplayer-networking)
- In-memory game state (Redis optional for persistence/scaling) (002-multiplayer-networking)
- TypeScript 5.9.3 (transpiled to ES2020+ via Vite/esbuild) + Vite 6.4.1 (dev server + bundler), jsdom 25.0.1 (test DOM) (003-gameplay-ux-fixes)
- In-memory game state (global variables in main.ts, migrating to GameState module pattern) (003-gameplay-ux-fixes)

- TypeScript 5.7.2 (transpiled via Vite/esbuild to ES2020+) + Vite 6.0 (bundler + dev server), Vitest 3.0 (testing framework) (001-game-interface)

## Project Structure

```text
src/
tests/
```

## Commands

npm test && npm run lint

## Code Style

TypeScript 5.7.2 (transpiled via Vite/esbuild to ES2020+): Follow standard conventions

## Recent Changes
- 003-gameplay-ux-fixes: Added TypeScript 5.9.3 (transpiled to ES2020+ via Vite/esbuild) + Vite 6.4.1 (dev server + bundler), jsdom 25.0.1 (test DOM)
- 002-multiplayer-networking: Added TypeScript 5.9.3 (frontend + backend)

- 001-game-interface: Added TypeScript 5.7.2 (transpiled via Vite/esbuild to ES2020+) + Vite 6.0 (bundler + dev server), Vitest 3.0 (testing framework)

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
