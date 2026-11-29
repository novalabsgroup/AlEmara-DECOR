/**
 * Company contact details. EDIT THESE before going live.
 * Everything on the site (header, contact section, footer, WhatsApp form) reads from here.
 */
export const site = {
  brand: "AlEmara Decor",
  // International format, digits only, no "+" (used for wa.me links)
  whatsapp: "905000000000",
  // Shown to visitors and used for tel: links
  phoneDisplay: "+90 500 000 00 00",
  phoneHref: "+905000000000",
  email: "info@alemaradecor.com",
  address: {
    ar: "إسطنبول، تركيا",
    tr: "İstanbul, Türkiye",
    en: "Istanbul, Türkiye",
    fr: "Istanbul, Turquie",
  },
  social: {
    instagram: "https://instagram.com/",
    facebook: "https://facebook.com/",
  },
} as const;
