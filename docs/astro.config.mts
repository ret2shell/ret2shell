import { mergeConfig } from "astro/config";
import theme from "./src/theme/astro.config.mts";

export default mergeConfig(theme, {
  site: process.env.DOCS_SITE || "http://localhost:4321/",
});
