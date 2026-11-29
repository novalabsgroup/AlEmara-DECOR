export const languages = {
  ar: { label: "العربية", short: "AR", dir: "rtl", locale: "ar_SY" },
  tr: { label: "Türkçe", short: "TR", dir: "ltr", locale: "tr_TR" },
  en: { label: "English", short: "EN", dir: "ltr", locale: "en_US" },
  fr: { label: "Français", short: "FR", dir: "ltr", locale: "fr_FR" },
} as const;

export type Lang = keyof typeof languages;
export const langs = Object.keys(languages) as Lang[];

type Item = { title: string; text: string };

export interface Dict {
  meta: { title: string; description: string };
  tagline: string;
  nav: { services: string; transform: string; projects: string; process: string; contact: string; quote: string; menu: string; close: string; language: string };
  hero: { title: [string, string]; sub: string; secondary: string };
  services: { title: string; sub: string; items: Item[] };
  transform: { eyebrow: string; title: string; sub: string; steps: Item[]; before: string; after: string };
  projects: { title: string; sub: string; residential: string; commercial: string; items: string[] };
  process: { title: string; sub: string; steps: Item[] };
  why: { title: string; text: string; points: Item[] };
  contact: {
    eyebrow: string; title: string; sub: string;
    name: string; phone: string; service: string; choose: string; message: string; send: string; note: string; required: string;
    whatsapp: string; call: string; email: string; address: string;
    greeting: string;
  };
  footer: { rights: string; follow: string };
}

export const ui: Record<Lang, Dict> = {
  ar: {
    meta: {
      title: "العمارة ديكور | ديكور وترميم وتشطيب المنازل والمحلات",
      description: "AlEmara Decor: ديكور داخلي، ترميم وتشطيب كامل للمنازل والفلل والمحلات التجارية والمكاتب. أسقف جبس، دهانات، مطابخ وحمامات.",
    },
    tagline: "للديكور والتشطيبات",
    nav: { services: "خدماتنا", transform: "التحوّل", projects: "أعمالنا", process: "طريقة العمل", contact: "تواصل", quote: "اطلب عرض سعر", menu: "القائمة", close: "إغلاق", language: "اللغة" },
    hero: {
      title: ["نصمّم المساحات", "وننفّذها بإتقان"],
      sub: "ديكور وترميم وتشطيب كامل للمنازل والمحلات والمكاتب، من الهيكل الخام حتى آخر لمسة إضاءة.",
      secondary: "شاهد أعمالنا",
    },
    services: {
      title: "فريق واحد للمشروع بالكامل",
      sub: "نتولى التصميم والتنفيذ والتشطيب، فلا تحتاج إلى التنسيق بين عدة جهات.",
      items: [
        { title: "ترميم المنازل والفلل", text: "تجديد شامل للشقق والفلل: تمديدات، جدران، أرضيات، وتشطيب نهائي." },
        { title: "تجهيز المحلات التجارية", text: "واجهات وديكورات ورفوف وإضاءة تُبرز منتجاتك وتجذب الزبائن." },
        { title: "أسقف الجبس والديكور", text: "أسقف معلّقة وكرانيش وإضاءة مخفية بتفاصيل دقيقة." },
        { title: "المطابخ والحمامات", text: "مطابخ وحمامات عصرية بخامات متينة وتشطيب أنيق." },
        { title: "الدهانات والجدران الديكورية", text: "دهانات حديثة، بلاستر ديكوري، وتجاليد خشبية وقماشية." },
        { title: "المطاعم والمكاتب", text: "مساحات تجارية مريحة وعملية تعكس هوية علامتك." },
      ],
    },
    transform: {
      eyebrow: "قبل وبعد",
      title: "من الخرسانة الخام إلى بيت مكتمل",
      sub: "مرّر للأسفل وشاهد كيف تتحوّل المساحة على يد فريقنا.",
      steps: [
        { title: "الهيكل الخام", text: "نبدأ بالقياس الدقيق وتجهيز التمديدات والبنية التحتية." },
        { title: "الأسقف والجدران والإضاءة", text: "نبني الأسقف الجبسية ونكسو الجدران ونوزّع الإضاءة." },
        { title: "التشطيب والتأثيث", text: "أرضيات ورخام ودهانات وأثاث حتى تسليم المفتاح." },
      ],
      before: "قبل",
      after: "بعد",
    },
    projects: {
      title: "مساحات بأسلوبنا",
      sub: "تصوّرات تصميمية توضّح الأساليب وجودة التشطيب التي ننفّذها.",
      residential: "سكني",
      commercial: "تجاري",
      items: ["صالون فيلا", "غرفة نوم رئيسية", "مطبخ عصري", "حمّام رخامي", "استقبال مكتب", "مطعم ومقهى", "متجر أزياء"],
    },
    process: {
      title: "كيف نعمل",
      sub: "خطوات واضحة من أول زيارة حتى تسليم المفتاح.",
      steps: [
        { title: "زيارة وقياس", text: "نزور الموقع، نستمع لاحتياجاتك، ونأخذ القياسات بدقة." },
        { title: "تصميم وعرض سعر واضح", text: "نقدّم تصوّر التصميم مع عرض سعر مفصّل بلا تكاليف مخفية." },
        { title: "تنفيذ وإشراف", text: "فريق متخصص ينفّذ العمل مع متابعة يومية وموقع نظيف." },
        { title: "تسليم وضمان", text: "نسلّم المشروع في موعده مع ضمان على الأعمال المنفّذة." },
      ],
    },
    why: {
      title: "الإتقان يسكن في التفاصيل",
      text: "ما يميّز مساحة عادية عن مساحة استثنائية هو الزوايا والفواصل واستقامة كل خط. وهذا ما نهتم به.",
      points: [
        { title: "سعر ثابت وواضح", text: "ما يُكتب في العرض هو ما تدفعه." },
        { title: "التزام بالمواعيد", text: "نخطط الجدول الزمني معك ونلتزم به." },
        { title: "خامات مختارة", text: "نعمل بعلامات موثوقة تدوم طويلاً." },
        { title: "ضمان بعد التسليم", text: "نبقى مسؤولين عن عملنا بعد التسليم." },
      ],
    },
    contact: {
      eyebrow: "تواصل معنا",
      title: "لنبدأ مشروعك",
      sub: "أرسل لنا تفاصيل المساحة وسنعود إليك بعرض سعر مناسب.",
      name: "الاسم",
      phone: "رقم الهاتف",
      service: "نوع الخدمة",
      choose: "اختر الخدمة",
      message: "تفاصيل المشروع",
      send: "إرسال عبر واتساب",
      note: "سيفتح واتساب ورسالتك جاهزة للإرسال.",
      required: "هذا الحقل مطلوب",
      whatsapp: "واتساب",
      call: "اتصال",
      email: "البريد الإلكتروني",
      address: "العنوان",
      greeting: "مرحباً العمارة ديكور، أرغب بعرض سعر.",
    },
    footer: { rights: "جميع الحقوق محفوظة", follow: "تابعنا" },
  },

  tr: {
    meta: {
      title: "AlEmara Decor | Dekorasyon, Tadilat ve Anahtar Teslim İnce İşler",
      description: "AlEmara Decor: evler, villalar, mağazalar ve ofisler için iç dekorasyon, tadilat ve anahtar teslim ince işler. Alçıpan tavan, boya, mutfak ve banyo.",
    },
    tagline: "Dekorasyon ve ince işler",
    nav: { services: "Hizmetler", transform: "Dönüşüm", projects: "Projeler", process: "Süreç", contact: "İletişim", quote: "Teklif alın", menu: "Menü", close: "Kapat", language: "Dil" },
    hero: {
      title: ["Özenle tasarlanan", "kusursuz mekânlar"],
      sub: "Evler, mağazalar ve ofisler için dekorasyon, tadilat ve anahtar teslim ince işler. Kaba betondan son ışığa kadar.",
      secondary: "Çalışmalarımız",
    },
    services: {
      title: "Projenin tamamı tek ekipte",
      sub: "Tasarım, uygulama ve ince işler tek elden; birden fazla firmayla uğraşmanıza gerek kalmaz.",
      items: [
        { title: "Ev ve villa tadilatı", text: "Daire ve villalarda komple yenileme: tesisat, duvar, zemin ve son kat işçilik." },
        { title: "Mağaza dekorasyonu", text: "Ürünlerinizi öne çıkaran cephe, iç tasarım, raf ve aydınlatma." },
        { title: "Alçıpan tavan ve dekor", text: "Asma tavanlar, kartonpiyerler ve gizli aydınlatma, kusursuz detaylarla." },
        { title: "Mutfak ve banyo", text: "Dayanıklı malzemeler ve şık işçilikle modern mutfak ve banyolar." },
        { title: "Boya ve dekoratif duvarlar", text: "Modern boyalar, dekoratif sıva, ahşap ve kumaş duvar kaplamaları." },
        { title: "Restoran ve ofisler", text: "Markanızın kimliğini yansıtan konforlu ve işlevsel ticari alanlar." },
      ],
    },
    transform: {
      eyebrow: "Önce ve sonra",
      title: "Kaba betondan tamamlanmış bir eve",
      sub: "Aşağı kaydırın ve mekânın ekibimizin elinde nasıl dönüştüğünü izleyin.",
      steps: [
        { title: "Kaba yapı", text: "Hassas ölçüm, tesisat ve altyapı hazırlığıyla başlıyoruz." },
        { title: "Tavan, duvar ve ışık", text: "Alçıpan tavanları kuruyor, duvarları kaplıyor, aydınlatmayı yerleştiriyoruz." },
        { title: "İnce işler ve mobilya", text: "Zemin, mermer, boya ve mobilya; anahtar teslimine kadar." },
      ],
      before: "Önce",
      after: "Sonra",
    },
    projects: {
      title: "Tarzımızı yansıtan mekânlar",
      sub: "Sunduğumuz stilleri ve işçilik kalitesini gösteren konsept görseller.",
      residential: "Konut",
      commercial: "Ticari",
      items: ["Villa salonu", "Ebeveyn yatak odası", "Modern mutfak", "Mermer banyo", "Ofis resepsiyonu", "Restoran ve kafe", "Butik mağaza"],
    },
    process: {
      title: "Nasıl çalışıyoruz",
      sub: "İlk ziyaretten anahtar teslimine kadar net adımlar.",
      steps: [
        { title: "Keşif ve ölçüm", text: "Mekânı ziyaret ediyor, ihtiyaçlarınızı dinliyor ve hassas ölçüm alıyoruz." },
        { title: "Tasarım ve net teklif", text: "Tasarım önerisini, gizli maliyet içermeyen detaylı bir teklifle sunuyoruz." },
        { title: "Uygulama ve denetim", text: "Uzman ekip, günlük takip ve temiz bir şantiyeyle çalışır." },
        { title: "Teslim ve garanti", text: "Projeyi zamanında ve yapılan işlere garantiyle teslim ediyoruz." },
      ],
    },
    why: {
      title: "Ustalık detaylarda saklıdır",
      text: "Sıradan bir mekânı olağanüstü kılan; köşeler, birleşimler ve her çizginin düzgünlüğüdür. Biz tam olarak bunlara özen gösteriyoruz.",
      points: [
        { title: "Net ve sabit fiyat", text: "Teklifte ne yazıyorsa onu ödersiniz." },
        { title: "Zamanında teslim", text: "Takvimi birlikte planlıyor ve ona uyuyoruz." },
        { title: "Seçkin malzemeler", text: "Uzun ömürlü, güvenilir markalarla çalışıyoruz." },
        { title: "Teslim sonrası garanti", text: "Teslimden sonra da işimizin arkasındayız." },
      ],
    },
    contact: {
      eyebrow: "İletişim",
      title: "Projenize başlayalım",
      sub: "Mekânın detaylarını gönderin, size özel bir teklifle dönüş yapalım.",
      name: "Adınız",
      phone: "Telefon numarası",
      service: "Hizmet türü",
      choose: "Bir hizmet seçin",
      message: "Proje detayları",
      send: "WhatsApp ile gönder",
      note: "WhatsApp, mesajınız hazır şekilde açılır.",
      required: "Bu alan zorunludur",
      whatsapp: "WhatsApp",
      call: "Telefon",
      email: "E-posta",
      address: "Adres",
      greeting: "Merhaba AlEmara Decor, teklif almak istiyorum.",
    },
    footer: { rights: "Tüm hakları saklıdır", follow: "Bizi takip edin" },
  },

  en: {
    meta: {
      title: "AlEmara Decor | Interior Decoration, Renovation & Finishing",
      description: "AlEmara Decor: interior decoration, renovation and turnkey finishing for homes, villas, shops and offices. Gypsum ceilings, paint, kitchens and bathrooms.",
    },
    tagline: "For decoration and finishing",
    nav: { services: "Services", transform: "Transformation", projects: "Work", process: "Process", contact: "Contact", quote: "Get a quote", menu: "Menu", close: "Close", language: "Language" },
    hero: {
      title: ["Spaces designed", "with precision"],
      sub: "Decoration, renovation and turnkey finishing for homes, shops and offices. From raw concrete to the final light.",
      secondary: "See our work",
    },
    services: {
      title: "One team for the whole project",
      sub: "Design, build and finishing under one roof, so you never have to coordinate between contractors.",
      items: [
        { title: "Home & villa renovation", text: "Complete makeovers: services, walls, floors and the final finish." },
        { title: "Shop fit-out", text: "Storefronts, interiors, shelving and lighting that make your products stand out." },
        { title: "Gypsum ceilings & decor", text: "Suspended ceilings, cornices and hidden lighting, detailed with care." },
        { title: "Kitchens & bathrooms", text: "Modern kitchens and bathrooms in durable materials with a refined finish." },
        { title: "Paint & decorative walls", text: "Modern paints, decorative plaster, wood and fabric wall cladding." },
        { title: "Restaurants & offices", text: "Comfortable, practical commercial spaces that reflect your brand." },
      ],
    },
    transform: {
      eyebrow: "Before and after",
      title: "From bare concrete to a finished home",
      sub: "Scroll down and watch the space change in our team's hands.",
      steps: [
        { title: "The raw shell", text: "We start with precise measurements and prepare all services." },
        { title: "Ceilings, walls and light", text: "We build the gypsum ceilings, clad the walls and place the lighting." },
        { title: "Finishing and furnishing", text: "Floors, marble, paint and furniture, right up to handover." },
      ],
      before: "Before",
      after: "After",
    },
    projects: {
      title: "Spaces in our style",
      sub: "Concept visuals of the styles and finish quality we deliver.",
      residential: "Residential",
      commercial: "Commercial",
      items: ["Villa living room", "Master bedroom", "Modern kitchen", "Marble bathroom", "Office reception", "Restaurant & café", "Boutique store"],
    },
    process: {
      title: "How we work",
      sub: "Clear steps from the first visit to the day we hand you the keys.",
      steps: [
        { title: "Visit and measure", text: "We visit the site, listen to what you need and take precise measurements." },
        { title: "Design and a clear quote", text: "We present the design with a detailed quote and no hidden costs." },
        { title: "Build and supervise", text: "A specialist team, daily follow-up and a clean site." },
        { title: "Handover and warranty", text: "We deliver on time, with a warranty on the work we do." },
      ],
    },
    why: {
      title: "Excellence lives in the details",
      text: "What separates an ordinary room from an exceptional one is the corners, the joints and the straightness of every line. That is what we care about.",
      points: [
        { title: "Fixed, clear pricing", text: "What is written in the quote is what you pay." },
        { title: "On-time delivery", text: "We plan the schedule with you and keep to it." },
        { title: "Selected materials", text: "Proven brands that are built to last." },
        { title: "Warranty after handover", text: "We stand behind our work after we leave." },
      ],
    },
    contact: {
      eyebrow: "Contact",
      title: "Let's start your project",
      sub: "Send us the details of your space and we will get back to you with a tailored quote.",
      name: "Your name",
      phone: "Phone number",
      service: "Service",
      choose: "Choose a service",
      message: "Project details",
      send: "Send via WhatsApp",
      note: "WhatsApp opens with your message ready to send.",
      required: "This field is required",
      whatsapp: "WhatsApp",
      call: "Call",
      email: "Email",
      address: "Address",
      greeting: "Hello AlEmara Decor, I would like a quote.",
    },
    footer: { rights: "All rights reserved", follow: "Follow us" },
  },

  fr: {
    meta: {
      title: "AlEmara Decor | Décoration intérieure, rénovation et finitions",
      description: "AlEmara Decor : décoration intérieure, rénovation et finitions clés en main pour maisons, villas, boutiques et bureaux. Plafonds en plâtre, peinture, cuisines et salles de bain.",
    },
    tagline: "Décoration et finitions",
    nav: { services: "Services", transform: "Transformation", projects: "Réalisations", process: "Méthode", contact: "Contact", quote: "Demander un devis", menu: "Menu", close: "Fermer", language: "Langue" },
    hero: {
      title: ["Des espaces conçus", "avec précision"],
      sub: "Décoration, rénovation et finitions clés en main pour maisons, boutiques et bureaux. Du béton brut à la dernière lumière.",
      secondary: "Voir nos travaux",
    },
    services: {
      title: "Une seule équipe, du début à la fin",
      sub: "Conception, travaux et finitions par la même équipe : vous n'avez rien à coordonner.",
      items: [
        { title: "Rénovation de maisons et villas", text: "Rénovation complète : réseaux, murs, sols et finitions." },
        { title: "Aménagement de boutiques", text: "Façades, agencement, rayonnages et éclairage qui mettent vos produits en valeur." },
        { title: "Plafonds en plâtre et décor", text: "Faux plafonds, corniches et éclairage indirect, soignés au détail près." },
        { title: "Cuisines et salles de bain", text: "Cuisines et salles de bain modernes, matériaux durables, finitions soignées." },
        { title: "Peinture et murs décoratifs", text: "Peintures modernes, enduits décoratifs, habillages bois et tissu." },
        { title: "Restaurants et bureaux", text: "Des espaces professionnels confortables qui reflètent votre identité." },
      ],
    },
    transform: {
      eyebrow: "Avant et après",
      title: "Du béton brut à une maison achevée",
      sub: "Faites défiler et regardez l'espace se transformer entre les mains de notre équipe.",
      steps: [
        { title: "Le gros œuvre", text: "Nous commençons par des mesures précises et la préparation des réseaux." },
        { title: "Plafonds, murs et lumière", text: "Nous créons les plafonds, habillons les murs et installons l'éclairage." },
        { title: "Finitions et mobilier", text: "Sols, marbre, peinture et mobilier, jusqu'à la remise des clés." },
      ],
      before: "Avant",
      after: "Après",
    },
    projects: {
      title: "Des espaces à notre image",
      sub: "Visuels conceptuels illustrant nos styles et la qualité de finition que nous livrons.",
      residential: "Résidentiel",
      commercial: "Commercial",
      items: ["Salon de villa", "Suite parentale", "Cuisine moderne", "Salle de bain en marbre", "Accueil de bureau", "Restaurant et café", "Boutique de mode"],
    },
    process: {
      title: "Notre méthode",
      sub: "Des étapes claires, de la première visite à la remise des clés.",
      steps: [
        { title: "Visite et métré", text: "Nous visitons le lieu, écoutons vos besoins et prenons des mesures précises." },
        { title: "Conception et devis clair", text: "Nous présentons le projet avec un devis détaillé, sans frais cachés." },
        { title: "Réalisation et suivi", text: "Une équipe spécialisée, un suivi quotidien et un chantier propre." },
        { title: "Livraison et garantie", text: "Nous livrons dans les délais, avec une garantie sur les travaux." },
      ],
    },
    why: {
      title: "L'excellence se joue dans les détails",
      text: "Ce qui distingue un espace ordinaire d'un espace exceptionnel, ce sont les angles, les joints et la rectitude de chaque ligne. C'est ce qui compte pour nous.",
      points: [
        { title: "Prix fixe et transparent", text: "Ce qui est écrit dans le devis est ce que vous payez." },
        { title: "Délais respectés", text: "Nous planifions le calendrier avec vous et nous le tenons." },
        { title: "Matériaux sélectionnés", text: "Des marques éprouvées, faites pour durer." },
        { title: "Garantie après livraison", text: "Nous restons responsables de notre travail." },
      ],
    },
    contact: {
      eyebrow: "Contact",
      title: "Lançons votre projet",
      sub: "Envoyez-nous les détails de votre espace, nous revenons vers vous avec un devis adapté.",
      name: "Votre nom",
      phone: "Téléphone",
      service: "Type de service",
      choose: "Choisissez un service",
      message: "Détails du projet",
      send: "Envoyer via WhatsApp",
      note: "WhatsApp s'ouvre avec votre message prêt à envoyer.",
      required: "Ce champ est obligatoire",
      whatsapp: "WhatsApp",
      call: "Appeler",
      email: "E-mail",
      address: "Adresse",
      greeting: "Bonjour AlEmara Decor, je souhaite un devis.",
    },
    footer: { rights: "Tous droits réservés", follow: "Suivez-nous" },
  },
};
