import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Search, Filter, X, MapPin, Star, DollarSign, ArrowDownUp, Heart, SlidersHorizontal } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { enhancedRestaurantApi } from "@/api/restaurant/enhanced";
import { restaurantSearchApi } from "@/api/restaurantSearch";
import { useDebounce } from "@/hooks/use-debounce";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { UnifiedFilters as UnifiedFiltersType, parseUnifiedFilters, syncUnifiedFiltersToUrl } from "@/lib/restaurantUrl";

interface UnifiedFiltersProps {
  /** Controlled mode: when provided, component is controlled and URL sync is delegated to parent. */
  filters?: UnifiedFiltersType;
  onFiltersChange?: (f: UnifiedFiltersType) => void;
  onClearFilters?: () => void;
  /** Compact mode for embedding inside a Sheet */
  variant?: 'sidebar' | 'sheet';
}

export function UnifiedFilters({ filters: controlledFilters, onFiltersChange, onClearFilters, variant }: UnifiedFiltersProps) {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  // URL-driven when uncontrolled
  const urlFilters = useMemo(() => parseUnifiedFilters(searchParams), [searchParams]);
  const filters = controlledFilters ?? urlFilters;

  const syncToUrl = (next: UnifiedFiltersType) => {
    const cleaned: UnifiedFiltersType = { ...next };
    // Reset page when filters change (keep view)
    if (JSON.stringify(next) !== JSON.stringify(filters)) {
      // page reset is handled by caller via sync helper (it will drop page if not set)
      // Ensure page resets to 1 when any filter aside from page/view changes
      if (next.page && next.page !== filters.page) {
        // keep explicit page change
      } else {
        delete cleaned.page;
      }
    }
    const params = syncUnifiedFiltersToUrl(cleaned);
    if (onFiltersChange) {
      onFiltersChange(cleaned);
    } else {
      setSearchParams(params, { replace: true });
    }
  };

  const updateFilters = (patch: Partial<UnifiedFiltersType>) => {
    const next: UnifiedFiltersType = { ...filters, ...patch };
    // normalize empty string deletes
    if (patch.q === '') delete next.q;
    if (patch.city === '') delete next.city;
    syncToUrl(next);
    if (isMobile) setIsSheetOpen(false);
  };

  const toggleArray = (key: 'cuisine' | 'price' | 'features', value: string) => {
    const cur = (filters[key] as string[] | undefined) ?? [];
    const norm = key === 'cuisine' || key === 'features' ? value.toLowerCase() : value;
    const next = cur.includes(norm) ? cur.filter(v => v !== norm) : [...cur, norm];
    updateFilters({ [key]: next.length ? next : undefined } as Partial<UnifiedFiltersType>);
  };

  const handleClear = () => {
    if (onClearFilters) {
      onClearFilters();
    } else {
      const keepView = filters.view ? { view: filters.view } : {};
      syncToUrl(keepView);
    }
    if (isMobile) setIsSheetOpen(false);
  };

  // ——— Search with debounce (300ms) ———
  const [localQ, setLocalQ] = useState(filters.q ?? "");
  const debouncedQ = useDebounce(localQ, 300);

  useEffect(() => {
    setLocalQ(filters.q ?? "");
  }, [filters.q]);

  useEffect(() => {
    if (debouncedQ !== (filters.q ?? "")) {
      const next: UnifiedFiltersType = { ...filters, q: debouncedQ || undefined };
      if (!debouncedQ) delete next.q;
      delete next.page;
      syncToUrl(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);

  // ——— options ———
  const { data: cuisineOptions = [] } = useQuery({
    queryKey: ["cuisine-options"],
    queryFn: enhancedRestaurantApi.getCuisineOptions,
  });

  const { data: cityOptions = [] } = useQuery({
    queryKey: ["city-options"],
    queryFn: enhancedRestaurantApi.getCityOptions,
  });

  const { data: availableFeatures = [] } = useQuery({
    queryKey: ["available-features"],
    queryFn: async () => {
      const f = await restaurantSearchApi.getAvailableFilters();
      return f.availableFeatures as string[];
    },
  });

  // autocomplete (reuse Enhanced pattern)
  const [autocompleteResults, setAutocompleteResults] = useState<string[]>([]);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  useEffect(() => {
    if (debouncedQ && debouncedQ.length >= 2) {
      enhancedRestaurantApi.searchWithAutocomplete(debouncedQ).then(r => {
        setAutocompleteResults(r);
        setShowAutocomplete(r.length > 0);
      });
    } else {
      setAutocompleteResults([]);
      setShowAutocomplete(false);
    }
  }, [debouncedQ]);

  const activeCount = useMemo(() => {
    let c = 0;
    if (filters.q) c++;
    if (filters.cuisine?.length) c += filters.cuisine.length;
    if (filters.price?.length) c += filters.price.length;
    if (filters.rating && filters.rating > 0) c++;
    if (filters.city) c++;
    if (filters.features?.length) c += filters.features.length;
    if (filters.favoritesOnly) c++;
    return c;
  }, [filters]);

  const priceOptions: { value: string; label: string }[] = [
    { value: "$", label: "$ — Budget" },
    { value: "$$", label: "$$ — Moderate" },
    { value: "$$$", label: "$$$ — Upscale" },
    { value: "$$$$", label: "$$$$ — Fine Dining" },
  ];

  const [showAdvanced, setShowAdvanced] = useState(false);

  const content = (
    <Card className={`${variant === 'sheet' ? 'p-0 border-0 shadow-none bg-transparent' : 'p-6 rounded-xl shadow-sm bg-background border sticky top-20'}`}>
      <div className="space-y-5">
        {/* Search */}
        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Input
              placeholder="Search restaurants, cuisines, or dishes..."
              value={localQ}
              onChange={(e) => setLocalQ(e.target.value)}
              className="pl-10 bg-background"
              aria-label="Search restaurants"
              onFocus={() => setShowAutocomplete(autocompleteResults.length > 0)}
              onBlur={() => setTimeout(() => setShowAutocomplete(false), 200)}
            />
          </div>
          {showAutocomplete && (
            <Card className="absolute z-10 w-full mt-1 p-2 max-h-48 overflow-y-auto shadow-lg">
              {autocompleteResults.map((r, i) => (
                <Button
                  key={i}
                  variant="ghost"
                  className="w-full justify-start text-left h-auto p-2"
                  onClick={() => {
                    setLocalQ(r);
                    setShowAutocomplete(false);
                  }}
                  aria-label={`Search for ${r}`}
                >
                  <Search className="h-3 w-3 mr-2 text-muted-foreground" aria-hidden="true" />
                  {r}
                </Button>
              ))}
            </Card>
          )}
        </div>

        {/* Quick row */}
        <div className="flex flex-wrap gap-3 items-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAdvanced(v => !v)}
            className="flex items-center gap-2 rounded-full"
            aria-expanded={showAdvanced}
            aria-controls="unified-advanced-filters"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 min-w-5 px-1.5 text-xs rounded-full">
                {activeCount}
              </Badge>
            )}
          </Button>

          {user ? (
            <div className="flex items-center gap-2">
              <Switch
                id="unified-favorites-only"
                checked={!!filters.favoritesOnly}
                onCheckedChange={(checked) => updateFilters({ favoritesOnly: checked || undefined })}
                aria-label="Filter by favorites"
              />
              <Label htmlFor="unified-favorites-only" className="text-sm font-medium cursor-pointer flex items-center gap-1.5">
                <Heart className="h-4 w-4 text-pink-500" aria-hidden="true" />
                Favorites
              </Label>
            </div>
          ) : (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-2 opacity-50">
                    <Switch id="unified-favorites-only-disabled" disabled aria-label="Favorites filter disabled" />
                    <Label htmlFor="unified-favorites-only-disabled" className="text-sm font-medium flex items-center gap-1.5">
                      <Heart className="h-4 w-4" aria-hidden="true" />
                      Favorites
                    </Label>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Log in to filter by your favorites</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          {activeCount > 0 && (
            <Button variant="ghost" size="sm" onClick={handleClear} className="text-muted-foreground ml-auto h-8">
              Clear all
            </Button>
          )}
        </div>

        {/* Active chips — Q4 pattern */}
        {activeCount > 0 && (
          <div className="flex flex-wrap gap-2" role="list" aria-label="Active filters">
            {filters.q && (
              <Badge variant="secondary" className="flex items-center gap-1.5 pl-3 pr-1 py-1.5 min-h-[36px] text-sm rounded-full" role="listitem">
                <Search className="h-3 w-3" aria-hidden="true" />
                <span className="max-w-[14ch] truncate">{filters.q}</span>
                <button
                  type="button"
                  onClick={() => updateFilters({ q: undefined })}
                  aria-label={`Remove search filter ${filters.q}`}
                  className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ml-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </Badge>
            )}
            {filters.favoritesOnly && (
              <Badge variant="secondary" className="flex items-center gap-1.5 pl-3 pr-1 py-1.5 min-h-[36px] text-sm rounded-full border border-pink-200 bg-pink-50 text-pink-700" role="listitem">
                <Heart className="h-3 w-3" aria-hidden="true" />
                <span>Favorites</span>
                <button
                  type="button"
                  onClick={() => updateFilters({ favoritesOnly: undefined })}
                  aria-label="Remove favorites filter"
                  className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-pink-200/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ml-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </Badge>
            )}
            {filters.cuisine?.map(c => (
              <Badge key={c} variant="secondary" className="flex items-center gap-1.5 pl-3 pr-1 py-1.5 min-h-[36px] text-sm rounded-full" role="listitem">
                <span className="capitalize">{c}</span>
                <button
                  type="button"
                  onClick={() => toggleArray('cuisine', c)}
                  aria-label={`Remove ${c} filter`}
                  className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ml-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </Badge>
            ))}
            {filters.price?.map(p => (
              <Badge key={p} variant="secondary" className="flex items-center gap-1.5 pl-3 pr-1 py-1.5 min-h-[36px] text-sm rounded-full" role="listitem">
                <span>{p}</span>
                <button
                  type="button"
                  onClick={() => toggleArray('price', p)}
                  aria-label={`Remove ${p} price filter`}
                  className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ml-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </Badge>
            ))}
            {filters.rating ? (
              <Badge variant="secondary" className="flex items-center gap-1.5 pl-3 pr-1 py-1.5 min-h-[36px] text-sm rounded-full" role="listitem">
                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                <span>{filters.rating}+</span>
                <button
                  type="button"
                  onClick={() => updateFilters({ rating: undefined })}
                  aria-label="Remove rating filter"
                  className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ml-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </Badge>
            ) : null}
            {filters.city && (
              <Badge variant="secondary" className="flex items-center gap-1.5 pl-3 pr-1 py-1.5 min-h-[36px] text-sm rounded-full" role="listitem">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                <span className="capitalize">{filters.city}</span>
                <button
                  type="button"
                  onClick={() => updateFilters({ city: undefined })}
                  aria-label={`Remove city filter ${filters.city}`}
                  className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ml-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </Badge>
            )}
            {filters.features?.map(fe => (
              <Badge key={fe} variant="secondary" className="flex items-center gap-1.5 pl-3 pr-1 py-1.5 min-h-[36px] text-sm rounded-full" role="listitem">
                <span className="capitalize">{fe}</span>
                <button
                  type="button"
                  onClick={() => toggleArray('features', fe)}
                  aria-label={`Remove ${fe} feature filter`}
                  className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ml-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        {/* Advanced grid */}
        {(showAdvanced || activeCount > 2) && (
          <div id="unified-advanced-filters" className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-border">
            {/* Cuisine */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Search className="h-4 w-4" aria-hidden="true" />
                Cuisine
              </Label>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {cuisineOptions.map(c => (
                  <label key={c} htmlFor={`unified-cuisine-${c}`} className="flex items-center gap-2 cursor-pointer py-1 rounded-md hover:bg-muted/50 px-1">
                    <Checkbox
                      id={`unified-cuisine-${c}`}
                      checked={!!filters.cuisine?.includes(c.toLowerCase())}
                      onCheckedChange={() => toggleArray('cuisine', c)}
                    />
                    <span className="text-sm">{c}</span>
                  </label>
                ))}
                {cuisineOptions.length === 0 && <p className="text-xs text-muted-foreground">No cuisines found</p>}
              </div>
            </div>

            {/* Price */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4" aria-hidden="true" />
                Price Range
              </Label>
              <div className="space-y-1">
                {priceOptions.map(({ value, label }) => (
                  <label key={value} htmlFor={`unified-price-${value}`} className="flex items-center gap-2 cursor-pointer py-1 rounded-md hover:bg-muted/50 px-1">
                    <Checkbox
                      id={`unified-price-${value}`}
                      checked={!!filters.price?.includes(value)}
                      onCheckedChange={() => toggleArray('price', value)}
                    />
                    <span className="text-sm">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Rating */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Star className="h-4 w-4" aria-hidden="true" />
                Minimum Rating: {filters.rating ?? 0}★
              </Label>
              <Slider
                value={[filters.rating ?? 0]}
                onValueChange={([v]) => updateFilters({ rating: v || undefined })}
                max={5}
                min={0}
                step={0.5}
                className="w-full"
                aria-label="Minimum rating"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Any</span>
                <span>5★</span>
              </div>
            </div>

            {/* City */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                City
              </Label>
              <Select
                value={filters.city ?? ""}
                onValueChange={(v) => updateFilters({ city: v || undefined })}
              >
                <SelectTrigger aria-label="City filter">
                  <SelectValue placeholder="All cities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Cities</SelectItem>
                  {cityOptions.map(city => (
                    <SelectItem key={city} value={city.toLowerCase()}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Features */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Filter className="h-4 w-4" aria-hidden="true" />
                Features
              </Label>
              <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                {availableFeatures.map(feat => (
                  <label key={feat} htmlFor={`unified-feature-${feat}`} className="flex items-center gap-2 cursor-pointer py-1 rounded-md hover:bg-muted/50 px-1">
                    <Checkbox
                      id={`unified-feature-${feat}`}
                      checked={!!filters.features?.includes(feat.toLowerCase())}
                      onCheckedChange={() => toggleArray('features', feat)}
                    />
                    <span className="text-sm capitalize">{feat}</span>
                  </label>
                ))}
                {availableFeatures.length === 0 && <p className="text-xs text-muted-foreground">No features available</p>}
              </div>
            </div>

            {/* Sort */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <ArrowDownUp className="h-4 w-4" aria-hidden="true" />
                Sort By
              </Label>
              <Select
                value={filters.sort ?? "rating"}
                onValueChange={(v) => updateFilters({ sort: v as UnifiedFiltersType['sort'] })}
              >
                <SelectTrigger aria-label="Sort by">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">Best Rating</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="distance">Distance</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>
    </Card>
  );

  // Mobile: Sheet wrapper, Desktop: sticky card
  if (variant === 'sheet') return content;

  if (isMobile) {
    return (
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" className="w-full flex items-center justify-center gap-2 rounded-xl shadow-sm">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeCount > 0 && <Badge variant="secondary" className="ml-1 rounded-full h-5 min-w-5 px-1.5">{activeCount}</Badge>}
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-full sm:max-w-sm overflow-y-auto bg-background">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="py-4">
            <UnifiedFilters filters={filters} onFiltersChange={onFiltersChange ?? ((f) => {
              const params = syncUnifiedFiltersToUrl(f);
              setSearchParams(params, { replace: true });
            })} onClearFilters={handleClear} variant="sheet" />
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return content;
}

// Re-export type for consumers
export type { UnifiedFiltersType };
