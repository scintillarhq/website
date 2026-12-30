---
name: webapp-building
description: Tools for building modern React webapps with TypeScript, Tailwind CSS and shadcn/ui. Best suited for applications with complex UI components and state management. Supports optional templates for specialized requirement.
---

# WebApp Building

**Stack**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui

## Workflow

1. `node skills.mjs webapp-building <website-title> [template-name]` — Initialize project in ./app
   - Without template: creates base project with 40+ shadcn/ui components
   - With template: applies specialized template and outputs template-specific config info
2. Edit source code in `src/` (or `src/config.ts` for templates)
3. Build the React app 

## Quick Start

### 1. Initialize from the repository root

Run `node skills.mjs webapp-building --list` to see bundled templates. Use `--dir <new-directory>` to override ./app and `--skip-install` for offline extraction. The target must not exist. Use the Node entry on all platforms.

```bash
# init project in ./app with website title
node skills.mjs webapp-building <website-title> [template-name]
cd ./app
```

**AI Agent Notes**:
- The project path is ./app
- Non-interactive execution with auto-confirm
- If template-name is provided, read info.md for template-specific information (config options, build instructions, etc.)

This creates a fully configured project with:

- ✅ React + TypeScript (via Vite)
- ✅ Tailwind CSS 3.4.19 with shadcn/ui theming system
- ✅ Path aliases (`@/`) configured
- ✅ 40+ shadcn/ui components pre-installed
- ✅ All Radix UI dependencies included
- ✅ Production build optimization with Vite
- ✅ Node 22.13+ and npm

### 2. Develop

Edit generated files in `src/`: page sections go in `src/sections/`, custom React hooks in `src/hooks/`, and TypeScript definitions in `src/types/`.

For templates: edit `src/config.ts` to customize content. Do not modify component files — all content configuration is in config.ts.

### 3. Build

```bash
# within project:
npm run build
```

**Output** (`dist/`):
- `index.html` — Entry point
- `assets/index-[hash].js` — Bundled JS
- `assets/index-[hash].css` — Bundled CSS
- Optimized images, fonts, other assets

**Optimizations**: Tree-shaking, code splitting, asset compression, minification, cache-busting hashes.


## Debugging

1. Fix source files
2. `npm run build`
3. Test `dist/`

## Reference

- [shadcn/ui Components](https://ui.shadcn.com/docs/components)
