# TODO IMPROVEMENTS

> Last updated: 2026-12-26

## Pending Changes

### Major dependency upgrades available
- **Category:** Dependency
- **Source:** `npm outdated`
- **What:** React 18.3 → 19.3, Tailwind 3.4 → 4.3, TypeScript 5.6 → 7.0, ESLint 9.12 → 10.10, `lucide-react` 0.446 → 1.47.
- **Where:** `package.json`
- **Why:** Security/perf fixes, new features. Tailwind 4 in particular changes the config format (CSS-first config, no `tailwind.config.js` by default).
- **Risk:** High — each is a major version; needs its own migration pass and manual verification, not a blanket bump.
- **Effort:** Medium–High (do one at a time)
