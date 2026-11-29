// @ts-check
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  // TODO: replace with the real domain before deploying (used for canonical + hreflang + OG URLs)
  site: "https://alemaradecor.com",
  i18n: {
    locales: ["ar", "tr", "en", "fr"],
    defaultLocale: "ar",
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  build: { inlineStylesheets: "auto" },
  image: { responsiveStyles: false },
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
});
