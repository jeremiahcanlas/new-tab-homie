import "@fontsource-variable/figtree/wght.css";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { COPY, LOCALE } from "./config/copy";
import { migrateStorage } from "./lib/migrate";

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing the #root element");

migrateStorage();
// Tells screen readers and font fallback which language the page is in.
document.documentElement.lang = LOCALE;
document.title = COPY.pageTitle;

// The condition is fixed at build time, so production drops the preview panel entirely.
const Page = import.meta.env.DEV ? lazy(() => import("./dev/DevApp")) : App;

createRoot(root).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </StrictMode>
);
