export const isBrowser = typeof window !== "undefined";

export const getWindowLocation = () => {
  if (!isBrowser) return null;
  return {
    href: window.location.href,
    pathname: window.location.pathname,
    search: window.location.search,
    origin: window.location.origin,
  };
};

export const redirectTo = (url: string, replace = false) => {
  if (!isBrowser) return;
  if (replace) {
    window.location.replace(url);
  } else {
    window.location.href = url;
  }
};

export const reload = () => {
  if (!isBrowser) return;
  window.location.reload();
};

export const goBack = () => {
  if (!isBrowser) return;
  if (window.history.length > 1) {
    window.history.back();
  } else {
    redirectTo("/login");
  }
};

export const openInNewTab = (url: string) => {
  if (!isBrowser) return;
  window.open(url, "_blank", "noopener,noreferrer");
};

export const printPage = () => {
  if (!isBrowser) return;
  window.print();
};

export const scrollToTop = (behavior: ScrollBehavior = "smooth") => {
  if (!isBrowser) return;
  window.scrollTo({ top: 0, behavior });
};

export const getLocalStorage = <T>(key: string, defaultValue: T): T => {
  if (!isBrowser) return defaultValue;
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
};

export const setLocalStorage = <T>(key: string, value: T) => {
  if (!isBrowser) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable
  }
};

export const removeLocalStorage = (key: string) => {
  if (!isBrowser) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage unavailable
  }
};

export const getDeferredPrompt = (): any | null => {
  if (!isBrowser) return null;
  return (window as any).deferredPrompt;
};

export const registerPushSubscription = (tag: string) => {
  if (!isBrowser) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    if (!("serviceWorker" in navigator)) {
      reject(new Error("Service Worker not supported"));
      return;
    }
    navigator.serviceWorker.ready.then((registration) => {
      (registration as any).pushManager.subscribe({ tag }).then(resolve).catch(reject);
    }).catch(reject);
  });
};

export const getPerformanceMemory = () => {
  if (!isBrowser) return null;
  return (performance as any).memory;
};

export const getConnectionInfo = () => {
  if (!isBrowser) return null;
  return (
    (navigator as any).connection ||
    (navigator as any).mozConnection ||
    (navigator as any).webkitConnection ||
    null
  );
};

export const getUrlParams = () => {
  if (!isBrowser) return new URLSearchParams();
  return new URLSearchParams(window.location.search);
};

export const base64Decode = (base64: string) => {
  if (!isBrowser) return "";
  return window.atob(base64);
};

export const createObjectUrl = (blob: Blob) => {
  if (!isBrowser) return "";
  return window.URL.createObjectURL(blob);
};

export const revokeObjectUrl = (url: string) => {
  if (!isBrowser) return;
  window.URL.revokeObjectURL(url);
};

export const matchMedia = (query: string) => {
  if (!isBrowser) return { matches: false } as MediaQueryList;
  return window.matchMedia(query);
};