import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { logError } from "#renderer/backend/client.ts";
import { router } from "#renderer/router.ts";
import { StoreFailure } from "#renderer/store.ts";
import "#renderer/styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

window.addEventListener("error", ({ error, message }) => logError(error ?? message));
window.addEventListener("unhandledrejection", ({ reason }) => logError(reason));

createRoot(root, {
  onCaughtError: (error) => {
    if (!(error instanceof StoreFailure)) logError(error);
  },
  onUncaughtError: logError,
}).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
