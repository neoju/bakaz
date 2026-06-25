# Eng3K — Agent Guide

English vocabulary learning app (3,000 words) with pronunciation testing via browser-based Whisper speech recognition.

## Stack

- React 19 + TypeScript ~6.0 + Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite` plugin — no `tailwind.config.js`)
- shadcn/ui with **base-nova** style (Base UI components, not Radix)
- Redux Toolkit with localStorage persistence (`eng3k_state` key)
- `@huggingface/transformers` for client-side Whisper inference (WebGPU)

## Path Alias

- `@/` → `./src/` (configured in `vite.config.ts` and `tsconfig.app.json`)

## Developer Commands

| Command | What it does |
|---------|-------------|
| `npm run dev` | Vite dev server |
| `npm run build` | `tsc -b && vite build` |
| `npm run lint` | `oxlint` — the only linter |
| `npm run preview` | Preview production build |

There is **no test runner** and **no typecheck script** separate from `build`.

## TypeScript Constraints

- `verbatimModuleSyntax: true` — use `import type` for type-only imports
- `noUnusedLocals: true` and `noUnusedParameters: true` — unused vars fail build
- `erasableSyntaxOnly: true` — no `enum`, no `namespace`, no parameter properties
- `jsx: "react-jsx"` — no need to import React for JSX

## Architecture

### Entry Points

- `src/main.tsx` — mounts `<App />` inside `<Provider store={store}>` + `<StrictMode>`
- `index.html` — loads `/src/main.tsx`

### State (Redux)

- `src/store/index.ts` — store configuration with localStorage hydration/persistence
- Slices:
  - `userSlice` — `username`, `isFirstVisit`
  - `progressSlice` — `learnedWords: number[]`, `pronunciationScores: Record<number, number>`
- Typed hooks: `useAppDispatch`, `useAppSelector` in `src/hooks/useRedux.ts`

### Key Libraries

- `src/lib/phonemes.ts` — IPA phoneme tokenizer; loads `public/words.json` on init
- `src/lib/pronunciation.ts` — Singleton `PronunciationTester` using Whisper (`onnx-community/whisper-base.en`) via WebGPU. Scores by Levenshtein distance between expected and spoken phoneme arrays.
- `src/lib/tts.ts` — Audio playback with Google Translate TTS fallback. Supports slow/turtle mode with cooldown UI.

### Data

- `public/words.json` — 3,000-word dataset with phonetics, definitions, CEFR levels, example sentences, and optional local audio paths
- `public/audio/` — local `.mp3` audio files referenced by `words.json`
- Word objects follow the `Word` interface in `src/types/index.ts`

## Tailwind v4 Notes

- Configuration lives in `src/index.css` using `@theme` and `@theme inline` blocks
- No `tailwind.config.js` — v4 uses CSS-based config
- Custom colors use CSS variables in `:root` and `.dark`
- Font: `@fontsource-variable/geist` (loaded in CSS)

## Styling Conventions

- Use `cn()` from `src/lib/utils.ts` for conditional Tailwind classes
- shadcn/ui components live in `src/components/ui/` (Base UI primitives, not Radix)
- Lucide icons throughout (`lucide-react`)
- Cards use green tint (`bg-green-50`) when pronunciation score > 79

## Operational Gotchas

- **Whisper model loads lazily** — first pronunciation test triggers model download (~70MB). `App.tsx` shows a loading indicator during init.
- **WebGPU required** for Whisper — falls back poorly; no graceful degradation path exists
- **localStorage state** — clearing site data resets all progress. The store auto-migrates missing fields (e.g., adds `pronunciationScores` if absent from old state).
- **Audio playback** uses Google Translate TTS as fallback when local audio is missing; may be blocked by CSP or network restrictions
- **No dark mode toggle** in UI, but `.dark` class is fully styled in CSS

## Adding shadcn Components

The project uses the `shadcn` CLI. Add components with:
```bash
npx shadcn add <component>
```
Registry style is `base-nova`, rsc: false, tsx: true. Aliases match `components.json`.
