<!--
SYNC IMPACT REPORT
==================
Version Change: Initial → 1.0.0
Modified Principles: N/A (initial constitution)
Added Sections:
  - Core Principles (5 principles defined)
  - Quality Standards
  - Development Workflow
  - Governance
Removed Sections: N/A
Templates Requiring Updates:
  ✅ spec-template.md - aligned with user-first and multiplayer principles
  ✅ plan-template.md - constitution check section references new principles
  ✅ tasks-template.md - task categorization reflects testing and deployment principles
  ⚠ Command files (.specify/templates/commands/*.md) - reviewed, no updates needed
Follow-up TODOs: None
-->

# Sequence Board Game Constitution

## Core Principles

### I. User-First Design

Every feature must prioritize player experience and game playability. Design decisions are validated through:

- Clear, intuitive game mechanics that match the physical board game rules
- Responsive UI that works seamlessly on both desktop and mobile devices
- Minimal latency for real-time multiplayer interactions
- Accessible controls and visual feedback for all player actions

**Rationale**: A board game implementation succeeds only when players can focus on strategy rather than fighting the interface. Real-time multiplayer requires instant feedback and reliability to maintain engagement.

### II. Multiplayer-First Architecture

The system is designed from the ground up for synchronized two-player gameplay over local networks:

- Game state must be authoritative and consistent across both clients
- Network communication must handle disconnections and reconnections gracefully
- Turn-based mechanics must be clearly indicated with proper synchronization
- Local network discovery and peer-to-peer or server-based architecture must be reliable

**Rationale**: Multiplayer synchronization is the core technical challenge. Building it as an afterthought leads to brittle, inconsistent gameplay. The architecture must guarantee that both players always see the same game state.

### III. Test-Driven Development (NON-NEGOTIABLE)

All game logic and multiplayer features follow strict TDD methodology:

- **Red**: Write tests that define expected behavior (game rules, network sync, UI interactions)
- **Green**: Implement minimal code to make tests pass
- **Refactor**: Clean up while maintaining passing tests

Critical areas requiring tests before implementation:

- Game rule enforcement (card placement, sequence detection, winning conditions)
- Multiplayer state synchronization
- Turn management and player actions
- Edge cases (simultaneous moves, network failures, invalid actions)

**Rationale**: Board game rules are complex with many edge cases. Multiplayer synchronization is error-prone. Tests prevent regressions and ensure rules are correctly implemented, making the game trustworthy and fun.

### IV. Browser-Based Simplicity

Favor web-native technologies and avoid unnecessary complexity:

- Use standard web technologies (HTML5, CSS3, JavaScript/TypeScript)
- Prefer WebSockets or WebRTC for real-time communication over custom protocols
- Minimize build tooling complexity - use modern bundlers only when beneficial
- Progressive enhancement: core game works first, enhancements layer on top
- No framework lock-in: choose libraries that solve specific problems without heavy dependencies

**Rationale**: Web games should be accessible without installation barriers. Simpler technology stacks are easier to debug, maintain, and deploy. Local network play shouldn't require complex server infrastructure.

### V. Incremental Delivery

Features are delivered in independently playable increments:

- **Phase 1**: Single board, basic game rules, local hot-seat mode (two players, same device)
- **Phase 2**: Local network multiplayer with basic synchronization
- **Phase 3**: Enhanced UI, animations, sound effects
- **Phase 4**: Advanced features (game history, replay, spectator mode)

Each phase must be fully playable and testable before moving to the next. No half-implemented features.

**Rationale**: Players can enjoy the game at each stage. Early phases validate core mechanics before investing in networking complexity. This approach reduces risk and provides early feedback.

## Quality Standards

### Gameplay Correctness

- All official Sequence rules must be enforced correctly
- Invalid moves must be prevented or clearly rejected with helpful feedback
- Winning conditions must be detected immediately and unambiguously
- Game state must never enter an inconsistent or unrecoverable state

### Performance Expectations

- Initial page load: < 3 seconds on standard broadband
- Move response time: < 100ms locally, < 300ms over local network
- UI animations: 60 FPS on devices from the last 3 years
- Memory usage: < 150MB for typical game session

### Browser Compatibility

- Support latest 2 versions of Chrome, Firefox, Safari, Edge
- Graceful degradation for older browsers (show compatibility warning)
- Responsive design: works on desktop (1024px+) and tablets (768px+)
- Touch and mouse input both supported

### Network Reliability

- Handle temporary disconnections without data loss
- Reconnection restores game state within 5 seconds
- Clear connection status indicators for both players
- Graceful handling when opponent disconnects (pause with notification)

## Development Workflow

### Feature Development Process

1. **Specification**: Write user-focused spec defining what players can do (use `/speckit.specify`)
2. **Planning**: Create technical plan with architecture decisions (use `/speckit.plan`)
3. **Test Creation**: Write failing tests for all acceptance scenarios
4. **Implementation**: Write minimal code to pass tests
5. **Manual Testing**: Play the game to verify fun factor and usability
6. **Code Review**: Review for code quality, test coverage, performance
7. **Integration**: Merge to main branch only when fully tested and playable

### Code Review Requirements

All code changes require review focusing on:

- Test coverage (unit tests for game logic, integration tests for multiplayer sync)
- Game rule correctness (verify against official Sequence rules)
- Performance (no unnecessary re-renders, efficient network usage)
- Accessibility (keyboard navigation, screen reader support where applicable)
- Code clarity (readable variable names, clear function purposes)

### Git Workflow

- Feature branches named: `###-feature-name` (e.g., `001-basic-board-setup`)
- Commits must be atomic and have clear messages
- Main branch must always be in a playable state
- Tags for each playable milestone: `v1.0-hotset-mode`, `v2.0-network-multiplayer`

## Governance

### Constitution Authority

This constitution supersedes all other development practices and opinions. When in doubt about approach, refer to these principles first.

### Amendment Process

1. Proposed changes must be documented with rationale
2. Changes require approval from project maintainer
3. Version number must be incremented according to semantic versioning:
   - **MAJOR**: Backward-incompatible changes (removing/redefining principles)
   - **MINOR**: New principles added or material expansions
   - **PATCH**: Clarifications, wording improvements, non-semantic fixes
4. All dependent templates must be updated to reflect changes
5. Migration plan required for breaking changes

### Compliance Review

All pull requests and feature implementations must verify compliance with:

- Test-driven development process followed (tests written first, evidence in commit history)
- User scenarios defined and testable
- Performance standards met (measurements required for network features)
- Browser compatibility validated (tested on minimum 2 browsers)
- Game rules correctness verified (manual play-testing required)

### Complexity Justification

Any deviation from Browser-Based Simplicity must be justified in writing:

- Why simpler alternatives are insufficient
- What specific problem the complexity solves
- Migration path if the complex solution fails

Examples requiring justification:

- Adding a heavyweight framework (React, Angular, Vue) instead of vanilla JS
- Using a custom network protocol instead of WebSockets/WebRTC
- Adding a build step beyond simple bundling
- Introducing a state management library for simple game state

**Version**: 1.0.0 | **Ratified**: 2025-12-22 | **Last Amended**: 2025-12-22
