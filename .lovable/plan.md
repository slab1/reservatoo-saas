

# Fix All Remaining Build Errors and Pain Points

## 3 Build Errors to Fix

### Error 1: Edge Function `external-api/index.ts` - OpenAPI Route Type Mismatch

The route definition declares responses for `200` and `401`, but the handler returns `500` for errors. OpenAPI strict typing requires all returned status codes to be declared in the route definition.

**Fix:** Add a `500` response to the route definition so the handler's `c.json({ error: ... }, 500)` is valid.

```typescript
// In getRestaurantsRoute, add 500 response:
responses: {
  200: { ... },
  401: { ... },
  500: {
    content: { "application/json": { schema: ErrorSchema } },
    description: "Internal server error",
  },
},
```

Same pattern for `getRestaurantByIdRoute` -- it returns `404` which is declared, so it's fine.

### Error 2 & 3: `pushManager` Not on `ServiceWorkerRegistration`

`src/providers/NotificationProvider.tsx` (line 52) and `src/utils/pwa-manager.ts` (line 138) use `registration.pushManager` which TypeScript doesn't recognize because the `lib` configuration doesn't include `WebWorker` types.

**Fix:** Add a type assertion on the registration object:

```typescript
// Cast to access pushManager
const subscription = await (registration as any).pushManager.subscribe({...});
```

Or add a minimal type declaration for `pushManager` at the top of each file:

```typescript
declare global {
  interface ServiceWorkerRegistration {
    pushManager: any;
  }
}
```

The cleanest approach is a single global type declaration file.

---

## Files to Modify

| File | Change |
|------|--------|
| `supabase/functions/external-api/index.ts` | Add `500` response to `getRestaurantsRoute` definition |
| `src/providers/NotificationProvider.tsx` | Cast `registration` to access `pushManager` |
| `src/utils/pwa-manager.ts` | Cast `registration` to access `pushManager` |

---

## Technical Details

### Edge Function Fix (lines 132-155)
Add `500` to the `responses` object in `getRestaurantsRoute`:
```typescript
500: {
  content: {
    "application/json": {
      schema: ErrorSchema,
    },
  },
  description: "Internal server error",
},
```

### Push Manager Type Fix
Create `src/types/service-worker.d.ts`:
```typescript
interface PushManager {
  subscribe(options?: PushSubscriptionOptionsInit): Promise<PushSubscription>;
  getSubscription(): Promise<PushSubscription | null>;
}

interface ServiceWorkerRegistration {
  pushManager: PushManager;
}
```

This adds the missing `pushManager` property globally so both files work without `as any` casts.

