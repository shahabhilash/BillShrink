# AGENTS.md

Permanent engineering rules for `billshrink`. Follow these on every task.

1. **Strict TypeScript**: Keep `strict: true` and `noUncheckedIndexedAccess: true`. Never use `any`, `@ts-ignore`, or unsafe casts without justification.
2. **No secrets in client bundle**: Only `NEXT_PUBLIC_*` variables may be referenced in client code. Never import `src/lib/server/*` from client components. Keep `import 'server-only'` in server modules.
3. **Server-side LLM calls only**: All LLM API calls (e.g., Gemini) must run strictly in server-side code (Route Handlers / Server Actions / `src/lib/server/`). Enforce daily cost cap (`LLM_DAILY_CAP_USD`) and IP rate limit (`IP_RATE_LIMIT_PER_MIN`).
4. **Deterministic cost math**: All token/cost/savings calculations must be deterministic pure TypeScript in `src/lib/engine/`. Never delegate cost math to an LLM.
5. **Zod validation everywhere**: Validate every external input (API request bodies, query params, env vars, LLM responses, third-party payloads) with `zod` schemas in `src/lib/schemas/`.
6. **Accessible components**: Every interactive control must have a proper label, keyboard support, visible focus state, and sufficient color contrast (WCAG AA).
7. **Small focused files**: Keep modules small, single-purpose, and easy to read and test.
8. **Conventional commits**: Use Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`, `ci:`).
9. **Protected files**: Never edit `BUILD_LOG.md`, `RETRO.md`, or `CUSTOMER_CONVERSATIONS.md`.

## UI rules

- Mobile-first. Breakpoints: 360, 640, 768, 1024, 1280. No horizontal scroll at 360px.
- Animate only transform and opacity. No layout-shifting animation (CLS must stay ~0).
- Respect `prefers-reduced-motion`: disable or shrink all non-essential motion.
- Use the `motion` library (Framer Motion) via `LazyMotion` + `domAnimation`, imported only in client components that need it. Never animate above-the-fold LCP content with a delay.
- Touch targets >= 44px, visible focus rings, AA contrast, light + dark theme via CSS variables.
- Durations 150-400ms, one easing curve across the app. Max one hero animation per screen.
