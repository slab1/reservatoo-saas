## Plan: fix the persistent blank preview paint

1. **Verify the exact blank route and runtime signal**
   - Reproduce the current preview at `/index` and `/` in the sandbox browser.
   - Capture console errors, page text, and a screenshot so we know whether React is failing, routing is wrong, or the preview iframe is blocked.

2. **Fix the likely route mismatch**
   - The app currently defines `/` but not `/index`, while the preview state says the current route is `/index`.
   - Add an explicit `/index` route that renders the same homepage as `/`, or redirect `/index` to `/`.

3. **Remove remaining preview-hostile head/meta behavior if confirmed**
   - Keep the already-removed CSP / X-Frame-Options meta tags out.
   - If the browser still logs security-header meta warnings, remove only invalid `http-equiv` tags that browsers require as real HTTP headers.

4. **Harden startup against blank paints**
   - Ensure React mounts even if environment diagnostics or error tracking throws during startup.
   - Keep auth loading non-blocking for public pages.

5. **Validate**
   - Load `http://localhost:8080/index` and `/` at the same 624×1158-style viewport.
   - Confirm the homepage paints and no fatal console errors remain.