import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./lib/i18n";
import { useAuthStore } from "./stores/useAuthStore";

// Load auth state from storage on app start
try {
  useAuthStore.getState().loadFromStorage();
} catch (error) {
  console.error("Error loading auth from storage:", error);
}

// Ensure root element exists
const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

try {
  createRoot(rootElement).render(<App />);
} catch (error) {
  console.error("Error rendering app:", error);
  rootElement.innerHTML = `
    <div style="padding: 20px; font-family: sans-serif;">
      <h1>Error Loading Application</h1>
      <p>${error instanceof Error ? error.message : "Unknown error"}</p>
      <p>Please check the browser console for more details.</p>
    </div>
  `;
}
