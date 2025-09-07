
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { logEnvironmentStatus } from "./utils/environment-checker";
import { performanceOptimizer } from "./utils/performance-optimizer";
import { memoryOptimizer } from "./utils/memory-optimizer";
import { productionMonitoring } from "./utils/production-monitoring";

// Initialize performance optimizations immediately for LCP improvement
performanceOptimizer.initialize();

// Initialize memory optimization
memoryOptimizer.performCleanup();

// Initialize production monitoring
if (process.env.NODE_ENV === 'production') {
  productionMonitoring.init();
}

// Check environment configuration on startup
logEnvironmentStatus();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
