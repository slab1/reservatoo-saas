
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { logEnvironmentStatus } from "./utils/environment-checker";
import { errorTracker } from "./utils/error-tracking";

// Check environment configuration on startup
logEnvironmentStatus();

// Global error monitoring: capture uncaught errors and unhandled promise rejections.
window.addEventListener("error", (event) => {
  errorTracker.captureError(event.error ?? new Error(event.message), {
    action: "window.onerror",
    source: event.filename,
    line: event.lineno,
  });
});
window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
  errorTracker.captureError(reason, { action: "unhandledrejection" });
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
);
