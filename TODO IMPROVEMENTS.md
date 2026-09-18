# TODO IMPROVEMENTS

> Last updated: 2026-09-17

## Pending Changes

### Unused dependency: `@supabase/supabase-js`
- **Category:** Dependency
- **Source:** repo grep — zero references to `supabase` anywhere in `src/`.
- **What:** Remove `@supabase/supabase-js` from `package.json` dependencies.
- **Where:** `package.json:14`
- **Why:** Dead weight — pulled in by the bolt.new starter template, never imported. Adds install size and a supply-chain surface with no payoff.
- **Risk:** Low, but confirm nothing outside `src/` (e.g. a script) references it before dropping.
- **Effort:** Low

### Run `npm audit fix` for transitive dev-tooling vulnerabilities
- **Category:** Dependency
- **Source:** `npm audit` output (21 vulnerabilities: 3 low, 5 moderate, 13 high) — all in transitive dev deps (`@babel/*`, `eslint` toolchain, `brace-expansion`, `ajv`, `@humanfs/node`). None reachable at runtime (no server, static SPA).
- **What:** Run `npm audit fix` (non-breaking patch bumps only). Do not use `--force` — it pulls in major bumps (see below).
- **Where:** `package-lock.json`, transitive deps.
- **Why:** Closes known ReDoS/file-read advisories in the dev toolchain.
- **Risk:** Low — dev-only deps, but still a dependency change; verify `npm run build` and `npm run lint` after.
- **Effort:** Low

### Major dependency upgrades available
- **Category:** Dependency
- **Source:** `npm outdated`
- **What:** React 18.3 → 19.3, Vite 5.4 → 8.3, Tailwind 3.4 → 4.3, TypeScript 5.6 → 7.0, ESLint 9.12 → 10.10, `lucide-react` 0.446 → 1.47.
- **Where:** `package.json`
- **Why:** Security/perf fixes, new features. Tailwind 4 in particular changes the config format (CSS-first config, no `tailwind.config.js` by default).
- **Risk:** High — each is a major version; needs its own migration pass and manual verification, not a blanket bump.
- **Effort:** Medium–High (do one at a time)

### No test coverage / no test runner configured
- **Category:** Test
- **Source:** repo inspection — no `vitest`/`jest` in `package.json`, no `*.test.ts(x)` files.
- **What:** Add `vitest` + `@testing-library/react`, then cover `usePortScanner` (port-list dedupe, add/remove, abort-on-remount) and `checkPort` (timeout/abort cleanup — the bug just fixed in this session).
- **Where:** new `src/hooks/usePortScanner.test.ts`, `package.json` (`devDependencies`, `scripts.test`), `vite.config.ts` (test block).
- **Why:** `usePortScanner` has the only non-trivial logic in the app (batching, abort races, mode switching); currently unverified except by hand.
- **Risk:** Adding a new devDependency — low risk to ship, but it's a new tool choice the user should confirm.
- **Effort:** Medium
