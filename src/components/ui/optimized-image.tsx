
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackSrc?: string;
  lazy?: boolean;
  blur?: boolean;
  aspectRatio?: string;
  sizes?: string;
  priority?: boolean;
  onLoadComplete?: () => void;
}

function buildSrcChain(src: string, fallbackSrc: string): string[] {
  const chain: string[] = [src];

  // Unsplash (and similar) URLs sometimes fail with transform params — retry bare.
  if (src.startsWith('http') && src.includes('?')) {
    const bare = src.split('?')[0];
    if (bare && bare !== src) chain.push(bare);
  } else if (/\.(jpg|png)$/i.test(src)) {
    chain.push(src.replace(/\.(jpg|png)$/i, '.webp'));
  }

  if (fallbackSrc && !chain.includes(fallbackSrc)) chain.push(fallbackSrc);
  return chain;
}

export const OptimizedImage = React.forwardRef<HTMLImageElement, OptimizedImageProps>(({
    src,
    alt,
    fallbackSrc = '/placeholder.svg',
    lazy = true,
    blur = true,
    aspectRatio,
    sizes = '100vw',
    priority = false,
    className,
    onLoad,
    onError,
    onLoadComplete,
    ...props
  }, forwardedRef) => {
  const [isLoading, setIsLoading] = useState(true);
  // Bounded list of sources to try; attemptIndex never moves backwards for a
  // given `src` prop, which makes an infinite reload loop impossible.
  const [chain, setChain] = useState<string[]>(() => buildSrcChain(src, fallbackSrc));
  const [attempt, setAttempt] = useState(0);
  const [exhausted, setExhausted] = useState(false);
  const [isInView, setIsInView] = useState(!lazy || priority);

  const currentSrc = chain[Math.min(attempt, chain.length - 1)] ?? fallbackSrc;
  const hasError = exhausted;

  // Reset only when the incoming `src` PROP changes — never when this component
  // itself swapped in a fallback source.
  const prevSrcProp = useRef(src);
  useEffect(() => {
    if (prevSrcProp.current === src) return;
    prevSrcProp.current = src;
    setChain(buildSrcChain(src, fallbackSrc));
    setAttempt(0);
    setExhausted(false);
    setIsLoading(true);
  }, [src, fallbackSrc]);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const setImageRef = useCallback((node: HTMLImageElement | null) => {
    imgRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  }, [forwardedRef]);

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (!lazy || priority || isInView) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
        }
      },
      { 
        rootMargin: '200px',
        threshold: 0.01 
      }
    );

    const currentContainer = containerRef.current;
    if (currentContainer) {
      observer.observe(currentContainer);
    }

    return () => {
      if (currentContainer) {
        observer.unobserve(currentContainer);
      }
      observer.disconnect();
    };
  }, [lazy, priority, isInView]);

  // Handle cached images and loading state
  useEffect(() => {
    if (isInView && imgRef.current) {
      if (imgRef.current.complete) {
        setIsLoading(false);
      }
    }
  }, [isInView]);

  // Fallback timeout to prevent endless loading state
  useEffect(() => {
    if (isLoading && isInView) {
      const timer = setTimeout(() => {
        setIsLoading(false);
        setAttempt((i) => (i < chain.length - 1 ? chain.length - 1 : i));
      }, 10000); // 10s timeout
      return () => clearTimeout(timer);
    }
  }, [isLoading, isInView, chain.length]);

  // Generate responsive srcSet for better performance
  const generateSrcSet = useCallback((baseSrc: string) => {
    if (baseSrc.includes('placeholder') || baseSrc.includes('data:') || baseSrc.includes('blob:')) return '';
    
    // Support both external (Unsplash, etc.) and local images
    if (baseSrc.startsWith('http')) {
      const sizes = [640, 768, 1024, 1280, 1536];
      
      // Clean up existing width parameters to avoid duplicates
      let baseUrl = baseSrc;
      if (baseSrc.includes('unsplash.com')) {
        const url = new URL(baseSrc);
        url.searchParams.delete('w');
        url.searchParams.delete('width');
        baseUrl = url.toString();
      }

      return sizes
        .map(size => {
          const separator = baseUrl.includes('?') ? '&' : '?';
          return `${baseUrl}${separator}w=${size}&q=75&auto=format ${size}w`;
        })
        .join(', ');
    }
    
    return undefined;
  }, []);

  const handleLoad = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
    setIsLoading(false);
    onLoad?.(event);
    onLoadComplete?.();
  }, [onLoad, onLoadComplete]);

  // Enhanced error handling with format fallback
  const handleError = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
    setAttempt((i) => {
      if (i < chain.length - 1) {
        setIsLoading(true);
        return i + 1;
      }
      // Chain exhausted — stop requesting anything else.
      setIsLoading(false);
      setExhausted(true);
      return i;
    });

    onError?.(event);
  }, [chain.length, onError]);

  return (
    <div 
      ref={containerRef}
      className={cn(
        "relative overflow-hidden bg-muted/20",
        aspectRatio && `aspect-[${aspectRatio}]`,
        className
      )}
      style={aspectRatio ? { aspectRatio: aspectRatio.replace('/', ' / ') } : undefined}
    >
      {isInView && (
        <img
          ref={setImageRef}
          src={currentSrc}
          alt={alt}
          srcSet={generateSrcSet(currentSrc)}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            "w-full h-full object-cover transition-all duration-500",
            isLoading && blur ? "scale-105 blur-lg" : "scale-100 blur-0",
            hasError ? "opacity-0" : "opacity-100",
            className
          )}
          {...props}
        />
      )}
      
      {/* Loading Placeholder */}
      {isLoading && blur && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/10 animate-pulse">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
});
OptimizedImage.displayName = 'OptimizedImage';
