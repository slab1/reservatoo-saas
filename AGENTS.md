# Project Notes

## Dependencies
- Bun is the sole package manager: `bun.lock` is the only lockfile; never re-create `package-lock.json` (it went stale and conflicted).
- Build/test tooling (vite, rollup, terser, esbuild, @swc/core, jest, @testing-library/*, caniuse-lite, baseline-browser-mapping, rollup) lives in `devDependencies`, never `dependencies`.
- Tailwind is v3: `postcss.config.js` must use the `tailwindcss: {}` (v3) plugin, not `@tailwindcss/postcss` (v4) — the project uses `@tailwind base` directives and `tailwind.config.ts`.
- Keep `zod` on v3 (`^3.25.76`): zod v4.6.x breaks 7 form-validation tests. Re-evaluate only together with `@hookform/resolvers` upgrade.
- Security overrides in `package.json` pin transitive packages (qs, body-parser, fast-uri, follow-redirects, etc.); keep them updated rather than deleting.
