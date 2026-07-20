# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, dependency-free HTML/CSS/JS dashboard template (`index.html`, `styles.css`, `script.js`). No build step, no package manager, no framework. Open `index.html` directly in a browser, or serve the directory with any static file server, to view it.

There are no test, lint, or build commands — there is no tooling configured in this repo.

## Architecture

**Single-page shell, three files, no bundler.** `index.html` holds all markup; `styles.css` holds all styling as CSS custom properties; `script.js` is one IIFE that renders every dynamic piece of UI into empty containers already present in the HTML (e.g. `#revenueChart`, `#channelList`, `#funnel`, `#campaignRows`). Charts are hand-built inline SVG (`document.createElementNS`), not a charting library.

**Theming is token-driven, not component-driven.** All color/spacing values are CSS custom properties defined once on `:root` (light default), redefined under `@media (prefers-color-scheme: dark)` scoped to `:root:where(:not([data-theme="light"]))`, and redefined again under `:root[data-theme="dark"]` / `:root[data-theme="light"]`. The three-way duplication is intentional: it lets the OS-level preference and an explicit user toggle (`#themeToggle` in `script.js`, which stamps `data-theme` on `<html>`) both work correctly, with the explicit toggle always winning. When adding new colors, add the token in all three blocks — never hardcode a hex value in a component rule.

**Series colors are fixed-order slots, not arbitrary hues.** `--series-1` through `--series-8` follow a specific validated ordering chosen for colorblind-safety (see the palette table in `styles.css`); when adding a new data series, take the next unused slot in order rather than picking an arbitrary color. Separately, `--good` / `--warning` / `--serious` / `--critical` are semantic status colors (used by `.badge`, `.stat-delta`) and must stay distinct from the series slots — don't reuse a series color for status, or vice versa.

**JS is one render pass per data range, no framework state.** `script.js` generates demo data with a seeded PRNG (`mulberry32`) keyed off the selected day range, so numbers are stable across reloads but change deterministically when the date-range buttons (`.range-btn`, 7D/30D/90D/12M) are clicked. `renderAll(days)` is the single entry point that redraws the stat sparklines and the revenue chart; the channel list, funnel, and campaigns table are rendered once from static arrays and don't respond to the range picker. If you wire real data in, replace the `build*`/seeded-random functions but keep the same render functions as the integration point.

**Responsive behavior lives entirely in `styles.css` media queries** (breakpoints at 1200px, 860px, 520px). Below 860px the sidebar becomes an off-canvas drawer toggled by `.app.nav-open`, driven by `#menuBtn` / `#scrim` in `script.js`.

## Git

- Remote: `origin` → `https://github.com/vikram831/dashboard.git`. Single branch, `main`, tracking `origin/main`.
- History is a single squashed `upload` commit — there is no established commit message convention to follow yet, so use plain, descriptive messages.
- No CI, hooks, or branch protection configured in this repo.


## Git Workflow

when making code changes
1. Never commit directly to main or master branch
2. Create a new branch before making changes.
3. Branch name format:
   - feature/<short-description>
   - fix/<short-description>
   - chore/<short-description>

4. Check wheather a branch already exists before creating new.
5. Keep commit small and focused 
6. Commit using conventional commits:
  - feat: 
  - fix:
  - chore:
  - docs: 
  - refector: 
  - test: 

7. Push the branch to remote
8. Open pull request before merging directly. 
9. Do not delete branches unless explicitly instructed.

