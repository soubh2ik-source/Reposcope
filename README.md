# Reposcope

**Understand Any Codebase.**  
An open-source AI-powered platform built with **Next.js (App Router)**, **React**, and **TypeScript** to explore, visualize, and understand any GitHub repository.

## Key Capabilities

- **Sleek Hero & Instant Repository Indexing**: Paste any GitHub URL or `owner/repo` slug (or press `/` to focus) to fetch repository metadata, recursive git trees, language distribution, commit history, and README documentation via `/api/github`.
- **Interactive Code Explorer**: Searchable, collapsible directory tree with syntax-highlighted source viewing, line numbers, clipboard copy, and local export/import breakdown.
- **Visual Module Dependency Map**: Interactive SVG architecture graph extracting relative imports across modules with directory filters, zoom controls, node inspection, and an accessible semantic table view.
- **AI Codebase Assistant**: Works immediately out of the box with a deterministic zero-key static engine, or connect Google Gemini / OpenAI in Settings (`/api/ai`) for deep multi-file reasoning.
- **Hidden Output Drawer**: Collapsed sticky footer bar that expands on click into a structured output console (**Executive Brief**, **JSON Spec**, **Health Signals**) with one-click copy and Markdown/JSON export.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Optional Environment Variables

Copy `.env.example` to `.env.local` if you want server-side tokens (optional — client-side Settings dialog also supports bringing your own keys):

```bash
GITHUB_TOKEN=ghp_...
GEMINI_API_KEY=AIza...
OPENAI_API_KEY=sk-...
```

## Deploy on Vercel

1. Push the repository to GitHub.
2. Import `soubh2ik-source/Reposcope` in Vercel and choose an available project slug such as `reposcope-ai`.
3. Optionally configure `GITHUB_TOKEN`, `GEMINI_API_KEY`, or `OPENAI_API_KEY` in Vercel Environment Variables.

## Scripts

```bash
npm run typecheck
npm run build
npm run start
```

## License

MIT — see [LICENSE](./LICENSE).
