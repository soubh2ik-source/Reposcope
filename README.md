# Reposcope

**Understand Any Codebase.**  
An open-source AI-powered platform built with **Next.js (App Router)**, **React**, and **TypeScript** to explore, visualize, and understand any GitHub repository.

## Features

- **Instant Repository Indexing**: Enter any public GitHub URL or `owner/repo` slug (e.g. `vitejs/vite`, `vercel/next.js`) to inspect its recursive tree, language breakdown, dependencies, README, and recent commit timeline.
- **Interactive Code Explorer**: Searchable collapsible directory tree, syntax-highlighted code viewer with line numbers, and one-click local export/import breakdown.
- **Visual Dependency Graph**: Interactive SVG architecture map extracting module imports across source files with directory filtering, node inspection, and an accessible semantic table view.
- **AI Codebase Assistant**: Works immediately out of the box with a deterministic built-in codebase engine, or connect Google Gemini / OpenAI via the Settings dialog (`/api/ai`) for deep multi-file Q&A.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Build & Typecheck

```bash
npm run typecheck
npm run build
```

## License

MIT — see [LICENSE](./LICENSE).
