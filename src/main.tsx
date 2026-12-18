import "@fontsource-variable/figtree/wght.css";
import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import Page from "./Page";
import { COPY, LOCALE } from "./config/copy";
import { migrateStorage } from "./lib/migrate";

const root = document.getElementById("root");
if (!root) throw new Error("index.html is missing the #root element");

migrateStorage();
// Tells screen readers and font fallback which language the page is in.
document.documentElement.lang = LOCALE;
document.title = COPY.pageTitle;

createRoot(root).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </StrictMode>
);
