# Sequence Board Game

A fully-featured, interactive implementation of the classic Sequence board game for two players in hot-seat mode. Built with TypeScript, Vite, and comprehensive test coverage.

![Game Status](https://img.shields.io/badge/status-production--ready-green)
![Tests](https://img.shields.io/badge/tests-193%20passing-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue)
![Accessibility](https://img.shields.io/badge/accessibility-WCAG%20compliant-blue)

## Features

### Core Gameplay
- **10×10 Game Board** with authentic Sequence card layout
- **Two-Player Hot-Seat Mode** - Pass and play on the same device
- **7 Cards per Player** with automatic drawing from deck
- **Dead Card Detection** - Cards become unplayable when positions occupied
- **Turn-Based Gameplay** with clear turn indicators and instructions

### Special Cards
- **Two-Eyed Jacks (♥J, ♦J)** - Wild cards, place anywhere
- **One-Eyed Jacks (♠J, ♣J)** - Remove opponent chips
- **Corner Spaces** - Free spaces usable by any player

### Winning
- **Sequence Detection** - Automatic detection in 4 directions (horizontal, vertical, both diagonals)
- **Win Condition** - First player to create 2 sequences wins
- **Winner Modal** - Celebration screen with game restart option
- **Sequence Highlighting** - Golden glow effect on completed sequences

### User Experience
- **Smooth Animations** - Chip placement fade-in, card selection lift effect
- **Visual Feedback** - Valid position highlighting, invalid move shake
- **Turn Instructions** - Dynamic instructions ("Select a card" / "Place your chip")
- **Responsive Design** - Works on desktop, tablet, and mobile devices

### Accessibility
- **Keyboard Navigation** - Full keyboard support (Tab, Enter, Space)
- **Touch Support** - Optimized for mobile and tablet devices
- **Screen Reader Support** - ARIA labels and roles throughout
- **Focus Indicators** - Clear visual focus for keyboard users
- **44×44px Touch Targets** - WCAG compliant minimum sizes

## Tech Stack

- **TypeScript 5.9.3** - Strict mode, full type safety
- **Vite 6.4.1** - Lightning-fast dev server and build tool
- **Vitest 3.2.4** - Unit and integration testing
- **Playwright 1.57.0** - End-to-end testing
- **Vanilla JavaScript** - No framework dependencies, lightweight bundle

## Getting Started

### Prerequisites
- Node.js 18+
- npm 9+

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd sequence-game

# Install dependencies
npm install

# Start development server
npm run dev
```

The game will be available at `http://localhost:3000` (or next available port).

### Building for Production

```bash
# Build the project
npm run build

# Preview production build
npm run preview
```

## Development

### Available Scripts

```bash
# Development
npm run dev              # Start dev server with HMR
npm run build            # Build for production
npm run preview          # Preview production build

# Testing
npm test                 # Run unit tests (watch mode)
npm run test:run         # Run unit tests (single run)
npm run test:ui          # Run tests with UI
npm run test:coverage    # Generate coverage report

# E2E Testing
npm run test:e2e         # Run E2E tests (headless)
npm run test:e2e:ui      # Run E2E tests with Playwright UI
npm run test:e2e:headed  # Run E2E tests with visible browser
npm run test:all         # Run all tests (unit + E2E)

# Type Checking
npm run type-check       # Run TypeScript type checking
```

### Project Structure

```
sequence-game/
├── src/
│   ├── game/           # Core game logic
│   │   ├── Board.ts    # Board state management
│   │   ├── Card.ts     # Card deck and dealing
│   │   ├── Player.ts   # Player state management
│   │   ├── GameState.ts # Centralized game state
│   │   └── SequenceDetector.ts # Win condition detection
│   ├── rules/          # Game rules and validation
│   │   ├── MoveValidator.ts # Move validation logic
│   │   └── TurnManager.ts   # Turn state management
│   ├── ui/             # UI rendering
│   │   ├── BoardRenderer.ts     # Board visualization
│   │   └── CardHandRenderer.ts  # Card hand display
│   ├── utils/          # Utilities and constants
│   │   ├── Constants.ts    # Game constants
│   │   └── BoardLayout.ts  # Official Sequence layout
│   ├── main.ts         # Application entry point
│   └── styles.css      # Global styles
├── tests/
│   ├── unit/           # Unit tests
│   ├── integration/    # Integration tests
│   └── e2e/            # End-to-end tests
└── index.html          # Entry HTML

```

### Testing

The project uses Test-Driven Development (TDD) with comprehensive test coverage:

- **Unit Tests**: 177 passing - Test individual modules in isolation
- **E2E Tests**: 16 passing - Test complete user workflows
- **Total Coverage**: 193 tests across 13 test files

```bash
# Run all tests
npm run test:all

# Watch mode for development
npm test

# Generate coverage report
npm run test:coverage
```

### Code Quality

- **100% TypeScript** - Full type safety with strict mode
- **Immutable State** - All state updates return new objects
- **Functional Approach** - Pure functions throughout
- **Comprehensive Tests** - TDD methodology with high coverage
- **ESLint Ready** - Linting configuration in place

## Game Rules

### Objective
Be the first player to create **two sequences** of five chips in a row.

### Gameplay
1. Each player starts with 7 cards
2. On your turn:
   - Select a card from your hand
   - Place a chip on a matching position on the board
   - Draw a new card from the deck
3. First player to complete 2 sequences wins!

### Special Cards
- **Two-Eyed Jacks (♥J, ♦J)**: Wild cards - place on any empty space
- **One-Eyed Jacks (♠J, ♣J)**: Remove any opponent's chip (not in a sequence)
- **Corner Spaces**: Free spaces - can be used by any player

### Sequences
- **5 in a row**: Horizontal, vertical, or diagonal
- **Corners count**: Corner spaces count as part of any sequence
- **Protected sequences**: Chips in completed sequences cannot be removed

## Accessibility

This game is built with accessibility in mind:

- ✅ **Keyboard Navigation**: Navigate with Tab, activate with Enter/Space
- ✅ **Screen Reader Support**: ARIA labels describe all game elements
- ✅ **Touch Friendly**: 44×44px minimum touch targets
- ✅ **Focus Indicators**: Clear visual focus for keyboard users
- ✅ **Responsive**: Works on mobile, tablet, and desktop

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Performance

- **Fast Loading**: < 3s initial load
- **Smooth Interactions**: < 100ms response time
- **60 FPS Animations**: Butter-smooth chip placement and card selection
- **Optimized Build**: Vite production optimizations

## Contributing

This project was built following TDD principles. To contribute:

1. Write tests first (Red)
2. Implement feature (Green)
3. Refactor if needed (Refactor)
4. Ensure all tests pass
5. Maintain immutable state patterns

## License

ISC

## Acknowledgments

- Original Sequence board game by Jax Ltd.
- Built with modern web technologies
- Fully typed with TypeScript
- Comprehensive test coverage with Vitest and Playwright

---

**Built with ❤️ using TypeScript, Vite, and Test-Driven Development**
