
import ReactGA from "react-ga4";

const TRACKING_ID = import.meta.env.VITE_GA_TRACKING_ID || "";
let isInitialized = false;

export const initGA = () => {
  if (TRACKING_ID && typeof ReactGA.initialize === "function") {
    ReactGA.initialize(TRACKING_ID);
    isInitialized = true;
    console.log("GA4 Initialized");
  } else {
    isInitialized = false;
    // Just a log, no warning to avoid console clutter for dev environments
    console.log("GA4 Tracking ID not found. Analytics disabled.");
  }
};

export const logPageView = () => {
  if (!isInitialized || typeof ReactGA.send !== "function") return;

  ReactGA.send({ hitType: "pageview", page: window.location.pathname + window.location.search });
};

export const logEvent = (category: string, action: string, label?: string) => {
  if (!isInitialized || typeof ReactGA.event !== "function") return;

  ReactGA.event({
    category,
    action,
    label,
  });
};
