## What I found

I ran a headless browser sweep over 11 routes and watched the network. TypeScript compiles clean and the dev server is healthy, but there is one real, serious bug.

### Bug 1 (critical): infinite image request loop in `OptimizedImage`

On the homepage, a single image was requested **940 times in 12 seconds**. Pages `/`, `/about` and `/restaurants/nearby` never reach network idle because of it, and the Restaurants data request (`rest/v1/restaurants?select=*`) gets aborted in the churn.

Root cause is a feedback loop between two pieces of `src/components/ui/optimized-image.tsx`:

```text
image fails to load
  -> handleError sets currentSrc = src-without-query-params, hasError=false, isLoading=true
  -> the "sync src prop" effect sees src !== currentSrc
  -> it resets currentSrc back to the original src and clears hasError
  -> the same image fails again -> repeat forever
```

The `hasError` guard is defeated because the sync effect clears it on every cycle.

### Bug 2: React "Function components cannot be given refs" warning

Logged on every page load. A `ref` is being passed to a component that isn't wrapped in `forwardRef`, somewhere near the app root. Needs a short trace to identify the exact component.

### Bug 3 (noise, not breakage)

- `VITE_STRIPE_PUBLISHABLE_KEY` not set — payments disabled in preview; warning fires on every page.
- Environment warnings about localhost app URL / default app name.
- Unsplash images return `ERR_BLOCKED_BY_ORB` in the sandbox — expected in this environment, but it is exactly what triggers Bug 1 for real users on flaky images.

## Plan

1. **Rewrite the source-state handling in `src/components/ui/optimized-image.tsx`**
   - Track the incoming `src` prop in a ref so the sync effect only resets state when the *prop* actually changes, not when the component itself swapped in a fallback.
   - Replace the ad-hoc fallback chain with an explicit, bounded attempt list: original src -> src without query params (Unsplash only) -> `fallbackSrc` -> stop. Once the list is exhausted, render the fallback and never re-request.
   - Keep the existing lazy-loading, blur placeholder and 10s timeout behaviour unchanged.

2. **Fix the ref warning** — trace which component at the app root receives a `ref` and either wrap it in `forwardRef` or drop the ref.

3. **Quiet expected preview warnings** — downgrade the Stripe / environment messages to a single dev-only log via the existing `logger` helper instead of repeating warnings on every route.

4. **Verify** — re-run the multi-route browser sweep and confirm: each image is requested once or twice (not hundreds of times), `/` and `/about` reach network idle, and the Restaurants query completes instead of aborting.

## Technical notes

- All changes are confined to `src/components/ui/optimized-image.tsx`, one root-level component for the ref fix, and the environment-checker/Stripe warning call sites.
- No database, RLS, or backend changes. No visual change to any page: same markup, same classes, same loading placeholder.
