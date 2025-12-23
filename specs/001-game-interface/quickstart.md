# Quickstart Guide: Interactive Sequence Game Interface

**Feature**: 001-game-interface | **Created**: 2025-12-22 | **Updated**: 2025-12-22

## Overview

This quickstart guide helps developers set up the development environment, run tests, and begin implementing the Sequence board game interface following TDD methodology.

## Prerequisites

- **Node.js**: Version 20.x or higher
- **Package Manager**: npm (comes with Node.js)
- **Code Editor**: VS Code recommended (with TypeScript support)
- **Git**: For version control
- **Modern Browser**: Chrome, Firefox, Safari, or Edge (latest 2 versions)

## Project Setup

### 1. Initialize Project

```bash
# Navigate to project root
cd /Users/deepak/sequence-game

# Initialize package.json if not already present
npm init -y

# Install core dependencies
npm install -D typescript@^5.7.2 vite@^6.0.0 vitest@^3.0.0 @vitest/ui@^3.0.0 jsdom@^25.0.0 @types/jsdom@^21.1.0
```

### 2. Create Configuration Files

**tsconfig.json** (TypeScript configuration):
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "types": ["vitest/globals", "@types/jsdom"]
  },
  "include": ["src/**/*", "tests/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**vite.config.ts** (Build and development server):
```typescript
import { defineConfig } from 'vite';

export default defineConfig({
  root: './public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    sourcemap: true,
  },
  server: {
    port: 3000,
    open: true,
  },
});
```

**vitest.config.ts** (Testing configuration):
```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json'],
      exclude: ['tests/**', '**/*.test.ts', 'node_modules/**', 'dist/**'],
    },
  },
});
```

**package.json scripts**:
```json
{
  "name": "sequence-game",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage",
    "type-check": "tsc --noEmit --watch"
  },
  "devDependencies": {
    "@types/jsdom": "^21.1.0",
    "@vitest/ui": "^3.0.0",
    "jsdom": "^25.0.0",
    "typescript": "^5.7.2",
    "vite": "^6.0.0",
    "vitest": "^3.0.0"
  }
}
```

### 3. Create Project Structure

```bash
# Create source directories
mkdir -p src/{game,ui,rules,utils}
mkdir -p tests/{unit,integration,test-utils}
mkdir -p public/assets

# Create initial HTML file
cat > public/index.html << 'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sequence Board Game</title>
  <link rel="stylesheet" href="/src/styles.css">
</head>
<body>
  <div id="app">
    <header>
      <h1>Sequence</h1>
      <div id="turn-indicator"></div>
    </header>
    <main>
      <div id="game-board"></div>
      <div id="player-hands">
        <div id="player1-hand" class="hand"></div>
        <div id="player2-hand" class="hand"></div>
      </div>
    </main>
    <footer>
      <button id="new-game">New Game</button>
    </footer>
  </div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
EOF

# Create placeholder main.ts
cat > src/main.ts << 'EOF'
console.log('Sequence Game - Hot Seat Mode');
// Entry point for game initialization
EOF

# Create placeholder CSS
touch src/styles.css

# Create .gitignore
cat > .gitignore << 'EOF'
node_modules/
dist/
.DS_Store
*.log
coverage/
.vite/
EOF
```

## Development Workflow

### TDD Three-Terminal Setup

For optimal TDD workflow, run these commands in separate terminal windows:

**Terminal 1 - Test Watch Mode**:
```bash
npm run test
```
- Automatically re-runs tests when files change
- Shows immediate feedback on Red-Green-Refactor cycle
- Fastest feedback loop for TDD

**Terminal 2 - Type Checking**:
```bash
npm run type-check
```
- Runs TypeScript compiler in watch mode
- Shows type errors as you code
- Doesn't emit files, just validates types

**Terminal 3 - Development Server**:
```bash
npm run dev
```
- Starts Vite dev server on http://localhost:3000
- Hot Module Replacement (HMR) for instant browser updates
- For manual testing and visual verification

### TDD Cycle (Red-Green-Refactor)

1. **RED**: Write a failing test
   ```typescript
   // tests/unit/Card.test.ts
   import { describe, it, expect } from 'vitest';
   import { createCard } from '../../src/game/Card';

   describe('Card', () => {
     it('should create a card with suit and rank', () => {
       const card = createCard('hearts', 'A');
       expect(card.suit).toBe('hearts');
       expect(card.rank).toBe('A');
       expect(card.id).toBe('hearts-A');
     });
   });
   ```
   - Save file → Terminal 1 shows **test failing** (RED)

2. **GREEN**: Write minimal code to pass
   ```typescript
   // src/game/Card.ts
   export function createCard(suit: string, rank: string) {
     return {
       suit,
       rank,
       id: `${suit}-${rank}`,
     };
   }
   ```
   - Save file → Terminal 1 shows **test passing** (GREEN)

3. **REFACTOR**: Improve code while keeping tests green
   ```typescript
   // src/game/Card.ts
   export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
   export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

   export interface Card {
     suit: Suit;
     rank: Rank;
     id: string;
   }

   export function createCard(suit: Suit, rank: Rank): Card {
     return { suit, rank, id: `${suit}-${rank}` };
   }
   ```
   - Save file → Terminal 1 confirms **tests still pass**
   - Terminal 2 confirms **no type errors**

## Implementation Order (Following User Stories)

### Phase 1: MVP (P1 User Stories)

**User Story 1: Game Board Visualization**
1. Write tests for Board creation (10x10 grid)
2. Write tests for corner space detection
3. Implement Board module
4. Write tests for BoardRenderer
5. Implement BoardRenderer
6. Verify in browser (Terminal 3)

**User Story 2: Interactive Card Hand**
7. Write tests for Card creation
8. Write tests for deck generation
9. Implement Card module
10. Write tests for CardHandRenderer
11. Implement CardHandRenderer
12. Verify in browser

**User Story 3: Chip Placement**
13. Write tests for Chip creation
14. Write tests for MoveValidator
15. Implement placement logic
16. Write tests for ChipRenderer
17. Implement ChipRenderer
18. Write integration test for full turn
19. Verify gameplay in browser

### Phase 2: Enhanced Gameplay (P2 User Stories)

**User Story 4: Special Cards (Jacks)**
20. Write tests for Two-Eyed Jack logic
21. Write tests for One-Eyed Jack logic
22. Implement special card handling
23. Update UI for special card feedback

**User Story 5: Sequence Detection**
24. Write tests for sequence detection algorithm
25. Implement SequenceDetector
26. Write tests for sequence highlighting
27. Implement visual sequence indicators

**User Story 6: Turn Management**
28. Write tests for TurnManager
29. Implement turn state transitions
30. Write tests for UI turn indicators
31. Implement turn display components

### Phase 3: Polish (P3 User Stories)

**User Story 7: Responsive & Accessible**
32. Add touch event tests
33. Implement touch support
34. Add keyboard navigation tests
35. Implement keyboard controls

## Running Tests

### Watch Mode (TDD)
```bash
npm run test
```
- Runs continuously, re-running on file changes
- Use for active development

### Single Run (CI/Pre-commit)
```bash
npm run test:run
```
- Runs all tests once and exits
- Use before committing or in CI pipelines

### Coverage Report
```bash
npm run test:coverage
```
- Generates HTML coverage report in `coverage/` directory
- Open `coverage/index.html` in browser to view
- Aim for >80% coverage on game logic modules

### UI Mode (Visual Test Explorer)
```bash
npm run test:ui
```
- Opens visual test interface in browser
- Useful for exploring test structure
- Can filter and run individual tests

## Building for Production

### Type Check + Build
```bash
npm run build
```
- Runs TypeScript type checking first (fails if type errors)
- Builds optimized production bundle to `dist/`
- Creates source maps for debugging

### Preview Production Build
```bash
npm run preview
```
- Serves production build locally
- Test performance and final bundle
- Verify <3s load time requirement

## Debugging

### Browser DevTools
1. Open http://localhost:3000 in Chrome/Firefox
2. Open DevTools (F12)
3. Source maps enable debugging TypeScript directly
4. Use breakpoints in .ts files (not compiled .js)

### VS Code Debugging
Create `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "chrome",
      "request": "launch",
      "name": "Launch Chrome against localhost",
      "url": "http://localhost:3000",
      "webRoot": "${workspaceFolder}/src",
      "sourceMaps": true
    }
  ]
}
```
- Set breakpoints in VS Code
- Press F5 to launch Chrome with debugger attached

### Test Debugging
```typescript
// In any test file
import { it } from 'vitest';

it.only('debug this specific test', () => {
  // This is the only test that will run
  debugger; // Breakpoint for Chrome DevTools
  // ... test code
});
```

## Common Issues & Solutions

### Issue: "Cannot find module" in tests
**Solution**: Ensure `tsconfig.json` includes `tests/**/*` and `vitest/globals` in types.

### Issue: DOM APIs not available in tests
**Solution**: Verify `vitest.config.ts` has `environment: 'jsdom'`.

### Issue: HMR not working
**Solution**:
- Check Vite dev server is running (Terminal 3)
- Ensure files are inside `src/` directory
- Hard refresh browser (Cmd+Shift+R / Ctrl+Shift+F5)

### Issue: Type errors in test files
**Solution**: Add `/// <reference types="vitest/globals" />` at top of test files, or ensure `tsconfig.json` includes `"types": ["vitest/globals"]`.

### Issue: Tests pass but types are wrong
**Solution**: Run `npm run type-check` separately. Vitest doesn't type-check, only tsc does.

## Performance Validation

### Load Time (<3s requirement)
```bash
npm run build
npm run preview
```
- Open browser DevTools → Network tab
- Hard refresh (disable cache)
- Check total load time (should be <3 seconds on fast connection)

### Interaction Response (<100ms requirement)
```typescript
// In integration tests
it('should place chip within 100ms', async () => {
  const start = performance.now();
  await placeChip(row, col);
  const duration = performance.now() - start;
  expect(duration).toBeLessThan(100);
});
```

### Memory Usage (<150MB requirement)
- Open browser DevTools → Performance Monitor
- Play full game
- Verify memory stays under 150MB

## Next Steps

1. ✅ **Project Setup Complete** (you are here)
2. ⏭️ **Write First Test**: Create `tests/unit/Card.test.ts` following TDD example above
3. ⏭️ **Implement First Module**: Create `src/game/Card.ts` to pass tests
4. ⏭️ **Continue TDD Cycle**: Follow Implementation Order section
5. ⏭️ **Generate Tasks**: Run `/speckit.tasks` when ready to create detailed task breakdown

## Resources

- **Project Plan**: [plan.md](./plan.md)
- **Feature Spec**: [spec.md](./spec.md)
- **Data Model**: [data-model.md](./data-model.md)
- **Module Contracts**: [contracts/module-interfaces.ts](./contracts/module-interfaces.ts)
- **Research**: [research.md](./research.md)

- **Vite Docs**: https://vite.dev
- **Vitest Docs**: https://vitest.dev
- **TypeScript Handbook**: https://www.typescriptlang.org/docs/

---

**Document Status**: Ready for implementation | **Last Updated**: 2025-12-22
