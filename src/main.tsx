import React from "react";
import ReactDOM from "react-dom/client";
import { AppProviders } from "./app/providers";
import { App } from "./app/App";
import "./styles/globals.css";

async function enableMocks() {
  if (import.meta.env.VITE_ENABLE_MOCKS === "false") return;
  const { worker } = await import("./mocks/browser");
  await worker.start({ onUnhandledRequest: "bypass" });
}

enableMocks().then(() => {
  // Expose a deterministic readiness signal for E2E requests that run immediately after navigation.
  document.documentElement.dataset.kurioReady = "true";
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </React.StrictMode>,
  );
}).catch((error: unknown) => {
  console.error("[KURIO] Falha ao inicializar o MSW; React não foi montado.", error);
  const root = document.getElementById("root");
  if (root) {
    root.textContent = "Não foi possível inicializar a aplicação. Verifique o console do navegador e recarregue a página.";
    root.setAttribute("role", "alert");
  }
});
