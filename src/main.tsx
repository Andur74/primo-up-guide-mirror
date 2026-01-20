import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.tsx";
import "./index.css";

// Register Service Worker for PWA + Push Notifications
// This ensures the SW is active and can receive push events
if ("serviceWorker" in navigator) {
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(swScriptUrl, registration) {
      console.log("[PWA] Service Worker registered:", swScriptUrl);
      if (registration) {
        console.log("[PWA] SW scope:", registration.scope);
      }
    },
    onOfflineReady() {
      console.log("[PWA] App ready to work offline");
    },
    onNeedRefresh() {
      // Auto-update SW without prompting user (for push to work reliably)
      console.log("[PWA] New content available, updating...");
      updateSW(true);
    },
    onRegisterError(error) {
      console.error("[PWA] SW registration error:", error);
    },
  });
}

createRoot(document.getElementById("root")!).render(<App />);
