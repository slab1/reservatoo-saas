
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

export function OptimizedImage({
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
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);
  const [isInView, setIsInView] = useState(!lazy || priority);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (!lazy || priority || isInView) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observerRef.current?.disconnect();
        }
      },
      { rootMargin: '50px' }
    );

    if (imgRef.current) {
      observerRef.current.observe(imgRef.current);
    }

    return () => observerRef.current?.disconnect();
  }, [lazy, priority, isInView]);

  // Generate responsive srcSet safely (only for known hosts that support resizing)
  const generateSrcSet = useCallback((baseSrc: string) => {
    try {
      const url = new URL(baseSrc);

      // Avoid breaking signed URLs / local assets / providers without image resizing.
      // Unsplash supports `w` and `q` parameters.
      if (url.hostname !== 'images.unsplash.com') return '';

      const widths = [640, 768, 1024, 1280, 1536];
      return widths
        .map((w) => {
          const u = new URL(baseSrc);
          u.searchParams.set('w', String(w));
          u.searchParams.set('q', '75');
          return `${u.toString()} ${w}w`;
        })
        .join(', ');
    } catch {
      return '';
    }
  }, []);

  const handleLoad = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
    setIsLoading(false);
    onLoad?.(event);
    onLoadComplete?.();
  }, [onLoad, onLoadComplete]);

  const handleError = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
    setHasError(true);
    setIsLoading(false);
    
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      setHasError(false);
    }
    
    onError?.(event);
  }, [currentSrc, fallbackSrc, onError]);

  return (
    <div 
      ref={imgRef}
      className={cn(
        "relative overflow-hidden bg-muted",
        aspectRatio && `aspect-[${aspectRatio}]`,
        className
      )}
    >
      {isInView ? (
        <img
          {...props}
          src={currentSrc}
          alt={alt}
          srcSet={generateSrcSet(currentSrc)}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          onLoad={handleLoad}
          onError={handleError}
          className={cn(
            "h-full w-full object-cover transition-all duration-300",
            isLoading && blur && "blur-sm scale-110",
            !isLoading && "blur-0 scale-100",
            "absolute inset-0"
          )}
        />
      ) : (
        <div className="absolute inset-0 bg-muted animate-pulse" />
      )}
      
      {isLoading && isInView && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
      
      {hasError && currentSrc === fallbackSrc && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground">
          <span className="text-sm">Image unavailable</span>
        </div>
      )}
    </div>
  );
}
