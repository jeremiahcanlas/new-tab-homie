import { lazy } from "react";
import App from "./App";

// What main.tsx renders: the preview panel in development, the app itself in a build.
// The condition is fixed at build time, so production drops the panel entirely.
// It lives outside main.tsx because React Fast Refresh only hot-swaps modules that
// export their components, and the entry file exports nothing.
const Page = import.meta.env.DEV ? lazy(() => import("./dev/DevApp")) : App;

export default Page;
