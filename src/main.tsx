
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { logEnvironmentStatus } from "./utils/environment-checker";
import { errorTracker } from "./utils/error-tracking";
import { productionMonitoring } from "./utils/production-monitoring";

// Check environment configuration on startup without blocking React from mounting.
try {
  logEnvironmentStatus();
} catch (error) {
  console.warn('Environment status check failed:', error);
}

// Global error monitoring: capture uncaught errors and unhandled promise rejections.
window.addEventListener("error", (event) => {
  try {
    errorTracker.captureError(event.error ?? new Error(event.message), {
      action: "window.onerror",
      source: event.filename,
      line: event.lineno,
    });
  } catch (error) {
    console.warn('Error tracker failed to capture window error:', error);
  }
});
window.addEventListener("unhandledrejection", (event) => {
  try {
    const reason = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
    errorTracker.captureError(reason, { action: "unhandledrejection" });
  } catch (error) {
    console.warn('Error tracker failed to capture unhandled rejection:', error);
  }
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
);

// Initialize production monitoring for real-user metrics
productionMonitoring.init();
