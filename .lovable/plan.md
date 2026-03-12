

# Fix Date Selection and Other Booking Pain Points

## Issue 1: Calendar Popover Doesn't Auto-Close After Date Selection (Primary Bug)

**Root Cause:** The `DateSelector` component uses a `Popover` with a `Calendar` inside, but there is no mechanism to close the popover after a date is selected. The user clicks a date, it updates the state, but the calendar stays open -- making it appear as though "the date was not selected."

**Fix:** Add `open`/`onOpenChange` state to the `Popover` in `DateSelector.tsx`, and close it when a date is selected via the `onSelect` handler.

```text
File: src/components/booking/DateSelector.tsx

- Add useState for popover open/close
- On date selection, close the popover
- Wire open/onOpenChange to Popover
```

## Issue 2: Default Date Initializes to Today But May Show Yesterday

**Root Cause:** In `MultistepBookingForm.tsx`, the initial state is `useState<Date | undefined>(new Date())`. The `new Date()` call captures the moment the component first renders. Due to timezone differences between the server and client, this can show yesterday's date.

**Fix:** No code change needed for the initialization itself -- `new Date()` is correct. However, the `disabled` check in `DateSelector` uses `date < startOfDay(new Date())` which correctly disables past dates. The real fix is ensuring the calendar auto-closes (Issue 1) so the user sees the date update.

## Issue 3: Past Date (Feb 18) Appears Visually Selectable

**Root Cause:** The disabled styling for past dates uses `opacity-50` which is subtle. The date "18" (yesterday) appeared highlighted with a blue circle because it was the `selected` date, even though it was in the past. When the initial `new Date()` is called in a timezone that makes it "yesterday," it creates confusion.

**Fix:** Update the initial date in `MultistepBookingForm.tsx` to always use `startOfDay(new Date())` so the initial date is clean. Also ensure the `disabled` check properly prevents past date selection.

## Issue 4: Calendar Missing `pointer-events-auto` in Base Component

**Root Cause:** The `Calendar` base component in `src/components/ui/calendar.tsx` does not include `pointer-events-auto` in its default className. While `DateSelector` manually adds it, other usages of `Calendar` (like `date-picker.tsx`) might have click issues inside popovers/dialogs.

**Fix:** Add `pointer-events-auto` to the Calendar base component's default className so it works everywhere.

---

## Other Pain Points Identified

### Pain Point A: Time Shows "17:00" Even When Restaurant Is Closed

When a restaurant is closed on the selected day, `availableTimes` returns an empty array, but the time dropdown still shows "17:00" from initial state. The `useEffect` sets time to `''` when no times are available, but the UI doesn't clearly communicate "closed on this day."

**Fix:** Show a "Restaurant is closed on this day" message in `DateTimeStep` when `availableTimes` is empty.

### Pain Point B: No Loading Indicator When Navigating to /booking Without a Restaurant

The `/booking` route without a restaurant ID shows an infinite loading spinner because `paramId` is undefined and `fetchRestaurant` never resolves with data.

**Fix:** Add a check in `Booking.tsx` -- if there's no `paramId`, skip loading and show the "Restaurant Not Found" / search UI immediately.

---

## Technical Details

### File: `src/components/booking/DateSelector.tsx`
- Import `useState` from React
- Add `const [open, setOpen] = useState(false)` 
- Pass `open` and `onOpenChange={setOpen}` to `<Popover>`
- Wrap `setDate` callback to also call `setOpen(false)` after selection

### File: `src/components/ui/calendar.tsx`
- Change line 19 from `className={cn("p-3", className)}` to `className={cn("p-3 pointer-events-auto", className)}`

### File: `src/components/booking/DateTimeStep.tsx`
- Add conditional message when `availableTimes.length === 0` to show "Restaurant is closed on this day"

### File: `src/pages/Booking.tsx`
- Add early return when `!paramId` to skip the loading state and show restaurant search UI directly

### File: `src/components/booking/MultistepBookingForm.tsx`
- No changes needed (initial date `new Date()` is correct)

---

## Summary of Changes

| File | Change | Impact |
|------|--------|--------|
| `src/components/booking/DateSelector.tsx` | Auto-close popover on date selection | Fixes the primary "date not selected" bug |
| `src/components/ui/calendar.tsx` | Add `pointer-events-auto` to default class | Prevents click issues in all Calendar usages |
| `src/components/booking/DateTimeStep.tsx` | Show "closed" message when no times available | Better UX for closed days |
| `src/pages/Booking.tsx` | Handle missing `paramId` gracefully | Fixes infinite loading on `/booking` |

