import { forwardRef, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Clock, MapPin, Utensils, TrendingUp } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useDebounce } from "@/hooks/use-debounce";

type RestaurantHit = {
  id: string;
  name: string;
  cuisine: string | null;
  price: string | null;
  rating: number | null;
  image_url: string | null;
};

const RECENT_KEY = "reservatoo:recent-searches";
const MAX_RECENT = 6;

const CUISINE_SUGGESTIONS = [
  "Italian",
  "Japanese",
  "Mexican",
  "Indian",
  "French",
  "Chinese",
  "Thai",
  "Mediterranean",
];

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function pushRecent(term: string) {
  const t = term.trim();
  if (!t) return;
  const current = loadRecent().filter(
    (x) => x.toLowerCase() !== t.toLowerCase(),
  );
  const next = [t, ...current].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export const GlobalSearch = forwardRef<HTMLButtonElement, object>((_props, ref) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<RestaurantHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const debounced = useDebounce(query, 220);

  // Keyboard shortcut ⌘K / Ctrl+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Refresh recent list when opened
  useEffect(() => {
    if (open) setRecent(loadRecent());
  }, [open]);

  // Live search
  useEffect(() => {
    let cancelled = false;
    const q = debounced.trim();
    if (!q) {
      setHits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const escaped = q.replace(/[%,]/g, " ");
    supabase
      .from("restaurants")
      .select("id,name,cuisine,price,rating,image_url")
      .or(
        `name.ilike.%${escaped}%,cuisine.ilike.%${escaped}%,description.ilike.%${escaped}%`,
      )
      .limit(8)
      .then(({ data, error }) => {
        if (cancelled) return;
        setLoading(false);
        if (error) {
          setHits([]);
          return;
        }
        setHits((data ?? []) as RestaurantHit[]);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const goToRestaurant = (r: RestaurantHit) => {
    pushRecent(r.name);
    setOpen(false);
    setQuery("");
    navigate(`/restaurants/${r.id}`);
  };

  const runQuery = (term: string) => {
    pushRecent(term);
    setOpen(false);
    setQuery("");
    navigate(`/restaurants?search=${encodeURIComponent(term)}`);
  };

  const goCuisine = (c: string) => {
    setOpen(false);
    setQuery("");
    navigate(`/restaurants?cuisine=${encodeURIComponent(c.toLowerCase())}`);
  };

  const showEmpty = useMemo(
    () => debounced.trim().length > 0 && !loading && hits.length === 0,
    [debounced, loading, hits.length],
  );

  return (
    <>
      <Button
        ref={ref}
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full justify-between gap-2 text-muted-foreground"
        aria-label="Open search"
      >
        <span className="flex items-center gap-2">
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline">Search restaurants, cuisines…</span>
          <span className="sm:hidden">Search…</span>
        </span>
        <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search restaurants, cuisines, dishes…"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          {loading && (
            <div className="px-4 py-6 text-center text-sm text-muted-foreground">
              Searching…
            </div>
          )}

          {showEmpty && (
            <CommandEmpty>
              No matches for &ldquo;{debounced}&rdquo;. Press Enter to search all
              restaurants.
            </CommandEmpty>
          )}

          {!query.trim() && recent.length > 0 && (
            <>
              <CommandGroup heading="Recent searches">
                {recent.map((r) => (
                  <CommandItem
                    key={r}
                    onSelect={() => runQuery(r)}
                    value={`recent-${r}`}
                  >
                    <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                    {r}
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
            </>
          )}

          {hits.length > 0 && (
            <CommandGroup heading="Restaurants">
              {hits.map((r) => (
                <CommandItem
                  key={r.id}
                  onSelect={() => goToRestaurant(r)}
                  value={`r-${r.id}-${r.name}`}
                  className="flex items-center gap-3"
                >
                  <div className="h-9 w-9 rounded-md bg-muted overflow-hidden flex-shrink-0">
                    {r.image_url && (
                      <img
                        src={r.image_url}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{r.name}</div>
                    <div className="truncate text-xs text-muted-foreground flex items-center gap-2">
                      {r.cuisine && <span>{r.cuisine}</span>}
                      {r.price && <span>· {r.price}</span>}
                      {typeof r.rating === "number" && (
                        <span>· ★ {r.rating.toFixed(1)}</span>
                      )}
                    </div>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {query.trim() && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Actions">
                <CommandItem
                  onSelect={() => runQuery(query)}
                  value="__see-all__"
                >
                  <Search className="mr-2 h-4 w-4" />
                  See all results for &ldquo;{query}&rdquo;
                </CommandItem>
              </CommandGroup>
            </>
          )}

          <CommandSeparator />
          <CommandGroup heading="Browse cuisines">
            {CUISINE_SUGGESTIONS.map((c) => (
              <CommandItem
                key={c}
                onSelect={() => goCuisine(c)}
                value={`cuisine-${c}`}
              >
                <Utensils className="mr-2 h-4 w-4 text-muted-foreground" />
                {c}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />
          <CommandGroup heading="Quick links">
            <CommandItem
              onSelect={() => {
                setOpen(false);
                navigate("/restaurants");
              }}
              value="__all__"
            >
              <TrendingUp className="mr-2 h-4 w-4" /> All restaurants
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                navigate("/nearby");
              }}
              value="__nearby__"
            >
              <MapPin className="mr-2 h-4 w-4" /> Nearby
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
});
GlobalSearch.displayName = "GlobalSearch";
