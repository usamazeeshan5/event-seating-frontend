# Interactive Event Seating Map

A React + TypeScript application for rendering interactive venue seating maps with 15,000+ seats.

## Quick Start

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173 to view the application.

## Architecture & Trade-offs

The app uses **HTML5 Canvas** instead of SVG/DOM elements to achieve 60fps performance at scale—rendering thousands of DOM nodes would cause layout thrashing. This choice requires manual hit detection for clicks and custom coordinate-based keyboard navigation. State is managed via React Context + useReducer (no external libraries) with localStorage persistence for seat selections. The minimal dependency footprint keeps the bundle small: only React and React-DOM at runtime.

## Incomplete Features

- Screen reader live region announcements for selection changes
- Pinch-zoom gesture refinement on mobile
- "Find N adjacent seats" helper
- WebSocket live seat status updates
- End-to-end tests with Playwright

## Running Tests

```bash
pnpm test:run    # Run once
pnpm test        # Watch mode
```

Tests cover utility functions (pricing, formatting) and context behavior (selection limits, toggle logic).
