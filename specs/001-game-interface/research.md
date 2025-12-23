# Research: Bundler and Testing Framework Selection

**Feature**: 001-game-interface | **Date**: 2025-12-22 | **Researcher**: Claude Sonnet 4.5

## Executive Summary

This research document evaluates bundler and testing framework options for the Sequence board game TypeScript web application. Recommendations prioritize the project's Browser-Based Simplicity constitutional principle while ensuring fast builds, excellent TypeScript support, and TDD-friendly tooling.

**Key Decisions**:
1. **Bundler**: Vite (with esbuild under the hood)
2. **Testing Framework**: Vitest

---

## 1. Bundler Selection

### Decision: Vite

**Recommendation**: Use Vite as the primary build tool for development and production bundling.

### Rationale

Vite represents the optimal balance between simplicity, developer experience, and performance for a TypeScript browser game:

1. **Minimal Configuration**: Vite provides zero-config TypeScript support out of the box. For a simple single-page game, the entire Vite configuration can be under 20 lines, aligning with Browser-Based Simplicity.

2. **Lightning-Fast Development**: Vite uses native ES modules in development with esbuild for dependency pre-bundling (10-100x faster than traditional bundlers). Hot Module Replacement (HMR) provides instant feedback during TDD cycles, critical for rapid iteration.

3. **Built-in Dev Server**: Includes a development server with automatic browser refresh, eliminating the need for separate tooling. This reduces complexity compared to cobbling together multiple tools.

4. **Production Optimization**: Uses Rollup for production builds with built-in code splitting, tree-shaking, and minification. The game will load faster (<3s initial load requirement) without manual optimization.

5. **TypeScript Native Support**: Vite transpiles TypeScript using esbuild (20-30x faster than tsc), but correctly defers type checking to a separate tsc process. This matches the 2025 best practice of using fast transpilers for builds while maintaining type safety.

6. **Future-Proof for Multiplayer**: When adding WebSocket-based multiplayer in Phase 2, Vite's dev server can proxy WebSocket connections easily, reducing future complexity.

### Alternatives Considered

#### esbuild (Standalone)

**Why Rejected**:
- Requires manual dev server setup (additional complexity)
- No built-in HMR out of the box
- Plugin ecosystem less mature than Vite
- Better suited for libraries or custom tooling, not web applications
- Would need to add separate tools for dev server, HMR, and hot reload

**Use Case**: esbuild excels in CI/CD pipelines or when building libraries, but for a web application, it adds more complexity than it removes.

#### TypeScript Compiler Only (tsc + no bundler)

**Why Rejected**:
- **No module bundling**: Browser would need to load 10+ separate TypeScript files, causing dozens of HTTP requests and slow initial load (violates <3s load requirement)
- **No dev server**: Would need to manually run a separate HTTP server (like `python -m http.server`), adding steps and complexity
- **No hot reload**: Every code change requires manual browser refresh, drastically slowing TDD workflow
- **No production optimization**: Output files wouldn't be minified or tree-shaken, resulting in larger bundle sizes
- **Modern module support issues**: Browsers have varying ES module support; a bundler handles compatibility automatically

**Use Case**: tsc-only works for Node.js applications or very simple demos, but is insufficient for a production-quality web application with performance requirements.

### Complexity Justification (Constitutional Requirement)

Per Constitution Section IV (Browser-Based Simplicity) and Section "Complexity Justification", any complexity must be justified by demonstrating why simpler alternatives are insufficient.

**Why the simplest alternative (TypeScript compiler only) is insufficient**:

1. **Performance Requirements Violated**: Without bundling, the game would load 10+ separate JavaScript modules, each requiring individual HTTP requests. This violates SC-001 (board identification within 5s) and the constitution's <3s initial load requirement.

2. **Development Speed Impact**: Manual browser refresh after each code change would slow TDD cycles from <1 second (with HMR) to 5-10 seconds (manual refresh + re-initialization). Over hundreds of test iterations, this adds hours of wasted time.

3. **Production Quality**: No minification means sending 2-3x more code to users. No tree-shaking means including unused library code. This violates memory usage constraints (<150MB) and performance goals.

4. **Browser Compatibility**: Different browsers handle ES modules differently. Vite automatically handles these inconsistencies, preventing subtle bugs in Safari vs Chrome vs Firefox.

**Why this complexity (Vite) is justified**:

- **Single Tool**: Vite replaces what would otherwise be 4-5 separate tools (dev server, bundler, TypeScript transpiler, module resolver, HMR system)
- **Zero Config**: Default Vite setup requires minimal configuration, not adding complexity but removing it
- **Constitutional Alignment**: Uses web-native technologies (ES modules in dev), no framework lock-in, progressive enhancement ready
- **Migration Path**: If Vite proves problematic, migration to esbuild or another bundler is straightforward (standard build tool interface)

**Specific Problem Solved**: Fast, iterative TDD development with production-quality output that meets constitutional performance and browser compatibility standards.

### Implementation Notes

**Recommended package.json scripts**:
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "type-check": "tsc --noEmit --watch"
  }
}
```

**Type Checking Strategy** (2025 best practice):
- **Development**: Run `tsc --noEmit --watch` in a separate terminal for real-time type errors
- **Production**: Run `tsc --noEmit` before `vite build` to gate production builds on type safety
- Vite transpiles TypeScript to JavaScript without type checking for speed, maintaining the separation of concerns

**Minimal vite.config.ts**:
```typescript
import { defineConfig } from 'vite';

export default defineConfig({
  root: './public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    port: 3000,
  },
});
```

---

## 2. Testing Framework Selection

### Decision: Vitest

**Recommendation**: Use Vitest as the primary testing framework for both unit and integration tests.

### Rationale

Vitest is the optimal testing framework for this TypeScript game project:

1. **Native TypeScript Support**: Vitest works with TypeScript out of the box with zero configuration. No need for ts-jest, babel, or other preprocessors. This aligns with Browser-Based Simplicity.

2. **Vite Integration**: Since we're using Vite as the bundler, Vitest uses the same Vite configuration and transformation pipeline. This eliminates configuration duplication and ensures test environment matches production environment.

3. **10-20x Faster Than Jest**: Independent benchmarks show Vitest running dramatically faster in watch mode, especially for TypeScript. For TDD with hundreds of test runs per session, this speed difference is critical.

4. **Jest API Compatibility**: Vitest implements most of Jest's API (`describe`, `it`, `expect`, etc.), making it familiar to developers and allowing reuse of Jest knowledge and tooling.

5. **Watch Mode Optimized for TDD**: Vitest's watch mode is designed for TDD workflows, re-running only changed tests instantly. This supports the Red-Green-Refactor cycle mandated by Constitution Principle III.

6. **Native ES Modules**: Handles modern JavaScript features and ES modules natively without transpilation tricks, matching the modern codebase approach.

7. **Built-in Coverage**: Includes coverage reporting via c8 or Istanbul without additional configuration.

### Alternatives Considered

#### Jest

**Why Rejected**:
- **Configuration Complexity**: Requires ts-jest or babel-jest for TypeScript support, adding configuration files and dependencies
- **Slower Performance**: 10-20x slower than Vitest in watch mode for TypeScript projects
- **ES Module Issues**: Limited native ES module support; requires experimental flags or workarounds
- **Duplication with Vite**: Would need separate configuration that duplicates Vite's TypeScript/module resolution settings

**Use Case**: Jest remains the standard for React Native apps or large enterprise codebases already standardized on Jest, but for new greenfield TypeScript projects with Vite, it's outdated.

#### Node.js Native Test Runner

**Why Rejected**:
- **TypeScript Setup Required**: Needs manual configuration with tsx or ts-node to run TypeScript tests
- **Smaller Ecosystem**: Fewer assertion libraries, mocking tools, and community resources
- **No Browser Environment**: Lacks jsdom or browser API simulation out of the box, requiring manual setup for testing DOM interactions (critical for game UI)
- **Limited Maturity**: Still relatively new (stable in Node 20), lacking features like snapshot testing, advanced mocking, parallel test execution optimizations

**Use Case**: Native test runner is suitable for simple Node.js libraries or backend services, but insufficient for browser-based UI testing without significant additional tooling.

### Feature Comparison

| Feature | Vitest | Jest | Node.js Native |
|---------|--------|------|----------------|
| **TypeScript Support** | Native, zero config | Requires ts-jest/babel | Requires tsx/ts-node |
| **Speed (Watch Mode)** | 10-20x faster | Baseline | Fast but basic |
| **ES Modules** | Native support | Experimental/limited | Native support |
| **Browser APIs (jsdom)** | Built-in | Built-in | Manual setup |
| **Configuration** | Minimal (uses Vite) | Separate config file | Minimal |
| **Ecosystem** | Growing rapidly | Mature, extensive | Small/emerging |
| **TDD Watch Mode** | Excellent | Good | Basic |
| **Coverage Reporting** | Built-in (c8) | Built-in | Requires c8/nyc |
| **Snapshot Testing** | Yes | Yes | No |
| **Parallel Execution** | Yes | Yes | Yes |

### Implementation Notes

**Minimal vitest.config.ts** (can share with Vite config):
```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true, // Use global describe/it/expect
    environment: 'jsdom', // Simulate browser DOM
    coverage: {
      provider: 'c8',
      reporter: ['text', 'html'],
      exclude: ['tests/**', '**/*.test.ts'],
    },
  },
});
```

**Recommended package.json test scripts**:
```json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest run --coverage",
    "test:run": "vitest run"
  }
}
```

**TDD Workflow**:
1. Run `npm run test` in watch mode (terminal 1)
2. Run `npm run type-check` for type errors (terminal 2)
3. Run `npm run dev` for browser preview (terminal 3)
4. Write failing test → watch mode immediately shows failure
5. Implement minimal code → watch mode shows pass
6. Refactor → watch mode confirms no regression

---

## Dependencies Overview

### Core Dependencies
```json
{
  "dependencies": {
    "typescript": "^5.7.2"
  },
  "devDependencies": {
    "vite": "^6.0.0",
    "vitest": "^3.0.0",
    "@vitest/ui": "^3.0.0",
    "jsdom": "^25.0.0",
    "@types/jsdom": "^21.1.0"
  }
}
```

**Total Dependencies**: ~4-5 dev dependencies
**Configuration Files**: 2 files (vite.config.ts can be shared with vitest.config.ts)
**Build Tools**: 1 tool (Vite, which uses esbuild internally)

### Complexity Assessment

This tooling setup is **minimal** for a modern TypeScript web application:
- Fewer dependencies than any React, Vue, or Angular setup
- Single build tool instead of webpack + babel + dev server
- Shared configuration between dev and test environments
- All tools are industry-standard, well-documented, and actively maintained

---

## 2025 Ecosystem Alignment

Both recommendations (Vite + Vitest) align with 2025 web development best practices:

1. **Hybrid Approach**: Use fast transpilers (esbuild via Vite) for development speed while keeping tsc for type safety
2. **ES Modules First**: Native ES module support is now standard
3. **Speed Matters**: Developer experience improvements from fast tools compound over project lifetime
4. **Zero Config Defaults**: Modern tools should work out of the box for common use cases
5. **Vite Ecosystem Dominance**: Vite adoption has exploded in 2025, with 60%+ of new TypeScript projects choosing alternatives to Jest

---

## Risk Assessment

### Vite Risks
- **Mitigation**: Backed by Vue.js core team and widespread industry adoption (used by Vue, Svelte, SolidJS ecosystems)
- **Migration Path**: If issues arise, can migrate to esbuild or Rollup with standard build tool patterns
- **Stability**: Vite 6.0 released in 2024 is mature and stable

### Vitest Risks
- **Mitigation**: API compatibility with Jest means migration path exists if needed
- **Ecosystem**: Rapidly growing adoption, official recommendation for Vite projects
- **Stability**: Vitest 3.0 released in 2025 is production-ready

---

## Compliance with Constitutional Principles

### I. User-First Design ✅
- Fast HMR and build times enable rapid iteration on UI/UX
- Production optimization ensures <3s load time requirement

### II. Multiplayer-First Architecture ✅
- Vite dev server can proxy WebSocket connections for future multiplayer
- Clean separation of build and runtime enables testing of sync logic

### III. Test-Driven Development (NON-NEGOTIABLE) ✅
- Vitest watch mode optimized for Red-Green-Refactor TDD workflow
- 10-20x faster test execution enables hundreds of iterations per session
- Native TypeScript support removes friction from writing tests

### IV. Browser-Based Simplicity ✅
- Vite: minimal config, uses web-native technologies, no framework lock-in
- Vitest: zero additional config beyond Vite, shares transformation pipeline
- Combined: 2 config files, ~5 dependencies, 1 build tool

### V. Incremental Delivery ✅
- Fast build times enable rapid deployment of incremental features
- Vite preview mode allows testing production builds before deployment

---

## Recommendations Summary

| Decision | Choice | Key Benefit |
|----------|--------|-------------|
| **Bundler** | Vite | Zero-config TypeScript, fast HMR, built-in dev server, production optimization |
| **Testing** | Vitest | Native TypeScript, 10-20x faster than Jest, seamless Vite integration, TDD-optimized |
| **Type Checking** | tsc --noEmit --watch | Parallel type checking during development, gates production builds |

### Next Steps

1. **Phase 0 Complete**: Use this research to update `plan.md` technical context
2. **Phase 1 Setup**: Create minimal `vite.config.ts` and `package.json` with recommended dependencies
3. **Phase 2 First Test**: Write first failing test in Vitest to begin TDD workflow
4. **Continuous Validation**: Run `tsc --noEmit` in CI to ensure type safety alongside Vitest tests

---

## Sources

### Bundler Research
- [Why Vite | Vite](https://vite.dev/guide/why)
- [Javascript Bundlers, Transpilers, and the Modern Toolchain: Best Choices in 2025 - Landskill](https://www.landskill.com/blog/javascript-bundlers-transpilers-25/)
- [Esbuild vs Vite: A Complete Build Tool Comparison | Better Stack Community](https://betterstack.com/community/guides/scaling-nodejs/esbuild-vs-vite/)
- [Best Webpack Alternatives: Modern JS Bundlers 2025](https://strapi.io/blog/modern-javascript-bundlers-comparison-2025)
- [ESBuild vs Vite: Speed Up Your JavaScript Builds Now](https://softwarehouse.au/blog/accelerating-builds-with-esbuild-or-vite/)
- [Features | Vite](https://vite.dev/guide/features)
- [Comparing the New Generation of Build Tools | CSS-Tricks](https://css-tricks.com/comparing-the-new-generation-of-build-tools/)

### Testing Framework Research
- [Jest vs Vitest: Which Test Runner Should You Use in 2025? | Medium](https://medium.com/@ruverd/jest-vs-vitest-which-test-runner-should-you-use-in-2025-5c85e4f2bda9)
- [Comparisons with Other Test Runners | Guide | Vitest](https://vitest.dev/guide/comparisons.html)
- [Jest vs Vitest: Choosing the Right Testing Framework for Your TypeScript Projects | Medium](https://medium.com/on-tech-by-leighton/jest-vs-vitest-choosing-the-right-testing-framework-for-your-typescript-projects-07f23c4aa76c)
- [Vitest vs Jest | Better Stack Community](https://betterstack.com/community/guides/scaling-nodejs/vitest-vs-jest/)
- [Vitest vs. Jest: Choosing The Right Testing Framework](https://saucelabs.com/resources/blog/vitest-vs-jest-comparison)
- [You might not need Jest — the Node.js native test runner is great | pawelgrzybek.com](https://pawelgrzybek.com/you-might-not-need-jest-the-node-js-native-test-runner-is-great/)
- [Using the node 18+ native test runner with TypeScript and React - Matthew Brown](https://matthewbrown.io/2025/09/04/node-test-runner)

---

**Research Complete**: 2025-12-22 | **Approval Status**: Pending review | **Next Phase**: Phase 1 (Data Model Design)
