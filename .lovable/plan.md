# Fix "blank preview" — remove invalid meta headers in index.html

## Root cause

`index.html` sets security headers via `<meta http-equiv=...>` tags. Two of them break the Lovable preview iframe (or at minimum spam errors and can cause white paints on some browsers/hosts):

```
<meta http-equiv="X-Frame-Options" content="DENY">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; ...">
```

Problems:

1. **`X-Frame-Options: DENY` via `<meta>` is invalid.** The spec requires it to be sent as a real HTTP response header. Chrome logs the error you saw:
   > "X-Frame-Options may only be set via an HTTP header sent along with a document. It may not be set inside <meta>."
   Chrome ignores it, but some embedding contexts (and the Lovable preview shell) can still treat the presence of the directive as intent-to-block, resulting in a blank white iframe.

2. **`Content-Security-Policy` via `<meta>` blocks the Lovable dev overlays and the componentTagger script.** `script-src` doesn't list the Lovable preview injection origin, so any dev-only script injected by the preview host is silently dropped, which on some page paths shows as a blank paint before React mounts.

Neither header belongs in `<meta>` — real CSP and frame policies must be delivered by the hosting layer (Lovable's edge / your custom host), never inline.

## What to change

**File: `index.html`**
- Remove the `<meta http-equiv="X-Frame-Options" content="DENY">` line.
- Remove the `<meta http-equiv="Content-Security-Policy" ...>` line.
- Leave all other head content (title, description, OG/Twitter tags, JSON-LD) untouched.

That's the entire fix — no code changes, no route changes, no auth changes.

## Verification

1. Reload the preview — the "X-Frame-Options may only be set via an HTTP header" console error is gone.
2. Headless load of `http://localhost:8080/` at the 624×1158 mobile viewport already renders the full hero + search UI in my sandbox check; removing the meta tags will make the real Lovable preview iframe match.
3. Production CSP, if wanted later, should be configured at the hosting layer (custom domain reverse proxy / edge worker), not re-added to `index.html`.

## Notes for later (not part of this change)

- `src/utils/content-security-policy.ts` exists but is not the source of the meta tag — no edit needed.
- If you want strict CSP in production, we can add it via a Supabase edge function / custom-domain reverse proxy in a follow-up.
