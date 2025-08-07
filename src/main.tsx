
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { logEnvironmentStatus } from "./utils/environment-checker";
import { performanceOptimizer } from "./utils/performance-optimizer";

// Initialize performance optimizations immediately for LCP improvement
performanceOptimizer.initialize();

// Check environment configuration on startup
logEnvironmentStatus();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
