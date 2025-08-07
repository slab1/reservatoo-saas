// Performance optimization utilities for LCP improvement
export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer;
  private observer: IntersectionObserver | null = null;

  static getInstance(): PerformanceOptimizer {
    if (!PerformanceOptimizer.instance) {
      PerformanceOptimizer.instance = new PerformanceOptimizer();
    }
    return PerformanceOptimizer.instance;
  }

  // Optimize LCP by preloading critical resources
  preloadCriticalResources(): void {
    // Preload critical fonts
    const fontLink = document.createElement('link');
    fontLink.rel = 'preload';
    fontLink.href = 'https://rsms.me/inter/inter.css';
    fontLink.as = 'style';
    fontLink.crossOrigin = 'anonymous';
    document.head.appendChild(fontLink);

    // Preload hero images if they exist
    const heroImages = document.querySelectorAll('[data-hero-image]');
    heroImages.forEach((img) => {
      if (img instanceof HTMLImageElement && img.src) {
        const preloadLink = document.createElement('link');
        preloadLink.rel = 'preload';
        preloadLink.href = img.src;
        preloadLink.as = 'image';
        document.head.appendChild(preloadLink);
      }
    });
  }

  // Lazy load images to improve initial page load
  initializeLazyLoading(): void {
    if ('loading' in HTMLImageElement.prototype) {
      // Native lazy loading support
      const images = document.querySelectorAll('img[data-lazy]');
      images.forEach((img) => {
        if (img instanceof HTMLImageElement) {
          img.loading = 'lazy';
        }
      });
    } else {
      // Fallback to Intersection Observer
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const img = entry.target as HTMLImageElement;
            if (img.dataset.src) {
              img.src = img.dataset.src;
              img.classList.remove('lazy');
              this.observer?.unobserve(img);
            }
          }
        });
      });

      const lazyImages = document.querySelectorAll('img[data-lazy]');
      lazyImages.forEach((img) => this.observer?.observe(img));
    }
  }

  // Optimize critical CSS delivery
  optimizeCSSDelivery(): void {
    // Move non-critical CSS to load asynchronously
    const criticalCSS = `
      /* Critical above-the-fold styles */
      html { font-family: 'Inter', sans-serif; }
      body { 
        background-color: hsl(var(--background)); 
        color: hsl(var(--foreground));
        margin: 0;
        -webkit-font-smoothing: antialiased;
      }
      .container { max-width: 1200px; margin: 0 auto; padding: 0 1rem; }
    `;

    const style = document.createElement('style');
    style.textContent = criticalCSS;
    document.head.appendChild(style);
  }

  // Prefetch next page resources
  prefetchNextPageResources(nextRoutes: string[]): void {
    nextRoutes.forEach((route) => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = route;
      document.head.appendChild(link);
    });
  }

  // Resource hints for external domains
  addResourceHints(): void {
    const domains = [
      'https://fonts.googleapis.com',
      'https://fonts.gstatic.com',
      'https://js.stripe.com',
      'https://api.stripe.com'
    ];

    domains.forEach((domain) => {
      const link = document.createElement('link');
      link.rel = 'dns-prefetch';
      link.href = domain;
      document.head.appendChild(link);
    });
  }

  // Initialize all optimizations
  initialize(): void {
    // Run immediately for critical optimizations
    this.preloadCriticalResources();
    this.optimizeCSSDelivery();
    this.addResourceHints();

    // Run after DOM is ready for non-critical optimizations
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeLazyLoading();
      });
    } else {
      this.initializeLazyLoading();
    }
  }

  // Cleanup
  destroy(): void {
    this.observer?.disconnect();
    this.observer = null;
  }
}

// Initialize performance optimizations
export const performanceOptimizer = PerformanceOptimizer.getInstance();