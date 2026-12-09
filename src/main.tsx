import "@fontsource-variable/figtree/wght.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { migrateStorage } from "./lib/migrate";

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing the #root element");

migrateStorage();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);
