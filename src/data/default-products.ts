import { deriveStockStatus, type CatalogProduct } from "@/lib/catalog-types";

interface StaticProductSeed {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  images: string[];
  priceBeforeSar: number;
  priceAfterSar: number | null;
  quantity: number;
  paymentOutcome: "SUCCEEDS" | "FAILS";
  categoryId: string;
  demoFlaky?: boolean;
}

/**
 * The hardcoded default products, shipped as plain TypeScript data (see
 * default-categories.ts for why, and for the "default-*" id namespacing).
 * Purchasable through the same cart/checkout/payment flow as any DB-backed
 * product. 2 (ids default-portable-usbc-monitor and
 * default-magnetic-speed-cube) are flagged to fail at checkout, simulating
 * a declined card; the rest succeed. One (default-notepad, "Blank Desk
 * Notepad") is flagged demoFlaky: its Add to Cart always uses a randomized
 * 200-3000ms delay, independent of the site-wide "simulate flaky network"
 * footer toggle (src/lib/demo-delay.ts) — a stable, discoverable target for
 * practicing wait strategies without changing any setting. Picked because
 * it's one of the static products not in the default featured slice
 * (DEFAULT_PRODUCTS.slice(0, 8) in src/lib/landing.ts) and doesn't already
 * carry another special meaning.
 *
 * Image paths point at /public/products/<descriptive-name>.jpg. Real photos
 * are being added product by product as they arrive; until a product has
 * its images, <SafeImage> (src/components/storefront/safe-image.tsx) swaps
 * a broken image for a placeholder automatically, so the catalog still
 * renders correctly either way. Source images get resized to a 1600px-wide
 * max and re-compressed on add (`npm run images:optimize`) — see the "keep
 * it under 1MB" note in the project's image rules.
 *
 * Arabic copy below is translated fresh from the English source rather than
 * carried over from the original product brief, which arrived with
 * corrupted (mojibake) Arabic text that couldn't be reliably reconstructed.
 */
const SEED: StaticProductSeed[] = [
  {
    id: "default-robot-vacuum",
    nameAr: "مكنسة روبوت ذكية",
    nameEn: "Smart Robot Vacuum",
    descriptionAr:
      "مكنسة كهربائية روبوتية صغيرة تتنقل تلقائيًا على أرضيات منزلك، وتلتقط الغبار والأوساخ دون أي جهد منك.",
    descriptionEn:
      "A compact robotic cleaner that navigates your floors automatically, picking up dust and debris so you don't have to.",
    images: [
      "/products/robot_vacuum_top_view_tile.jpg",
      "/products/robot_vacuum_top_view.jpg",
      "/products/robot_vacuum_side_profile.jpg",
      "/products/robot_vacuum_charging_dock.jpg",
      "/products/robot_vacuum_cleaning_hardwood.jpg",
    ],
    priceBeforeSar: 899,
    priceAfterSar: 749,
    quantity: 12,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-smart-home",
  },
  {
    id: "default-levitating-gadget",
    nameAr: "أداة مكتبية عائمة مغناطيسية",
    nameEn: "Levitating Desk Gadget",
    descriptionAr:
      "قطعة عرض مغناطيسية تطفو وتدور ببطء فوق قاعدتها، لتضيف لمسة مستقبلية إلى أي مكتب.",
    descriptionEn:
      "A magnetic display piece that floats and slowly rotates above its base, adding a futuristic touch to any desk.",
    images: [
      "/products/levitating_gadget_desk.png",
      "/products/levitating_gadget_0.png",
      "/products/levitating_gadget_2.png",
    ],
    priceBeforeSar: 249,
    priceAfterSar: null,
    quantity: 20,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-decorative",
  },
  {
    id: "default-standing-desk-converter",
    nameAr: "محوّل مكتب للوقوف",
    nameEn: "Standing Desk Converter",
    descriptionAr:
      "منصة قابلة لتعديل الارتفاع توضع فوق مكتبك الحالي، وتتيح لك التبديل بين الجلوس والوقوف أثناء العمل.",
    descriptionEn:
      "A height-adjustable platform that sits on your existing desk, letting you switch between sitting and standing while you work.",
    images: [
      "/products/standing_desk_converter_0.png",
      "/products/standing_desk_converter_isolated.png",
    ],
    priceBeforeSar: 599,
    priceAfterSar: 499,
    quantity: 3, // seeded low on purpose, same reasoning as Smart Water Bottle's 0 — makes the "Only N left!" low-stock message demonstrable
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
  },
  {
    id: "default-vertical-ergonomic-mouse",
    nameAr: "ماوس عمودي مريح",
    nameEn: "Vertical Ergonomic Mouse",
    descriptionAr:
      "فأرة حاسوب مصممة بشكل عمودي للحفاظ على وضعية طبيعية للمعصم، مما يقلل الإجهاد أثناء الاستخدام لفترات طويلة.",
    descriptionEn:
      "A mouse shaped to keep your wrist in a natural handshake position, reducing strain during long hours of use.",
    images: [
      "/products/vertical_mouse_styled.jpg",
      "/products/vertical_mouse_side.jpg",
      "/products/vertical_mouse_desk.jpg",
    ],
    priceBeforeSar: 129,
    priceAfterSar: null,
    quantity: 35,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
  },
  {
    id: "default-monitor-light-bar",
    nameAr: "شريط إضاءة للشاشة",
    nameEn: "Monitor Light Bar",
    descriptionAr:
      "مصباح رفيع يُثبَّت أعلى الشاشة ويضيء نحو الأسفل، مما يقلل الوهج وإجهاد العين أثناء العمل.",
    descriptionEn:
      "A slim light that clips to the top of your screen and shines downward, reducing glare and eye strain at your desk.",
    images: [
      "/products/monitor_light_bar_dark_setup.jpg",
      "/products/monitor_light_bar_dark_setup_2.jpg",
      "/products/monitor_light_bar_colorful_desk.jpg",
      "/products/monitor_light_bar_green_desk.jpg",
    ],
    priceBeforeSar: 179,
    priceAfterSar: 149,
    quantity: 25,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
  },
  {
    id: "default-portable-usbc-monitor",
    nameAr: "شاشة محمولة بمنفذ USB-C",
    nameEn: "Portable USB-C Monitor",
    descriptionAr:
      "شاشة ثانوية رفيعة تتصل عبر كابل USB-C واحد، تمنح جهازك المحمول مساحة عرض إضافية أينما ذهبت.",
    descriptionEn:
      "A slim second screen that connects over a single USB-C cable, giving your laptop extra display space wherever you go.",
    images: ["/products/usbc_monitor_desk_setup.jpg", "/products/usbc_monitor_coding_setup.jpg"],
    priceBeforeSar: 749,
    priceAfterSar: null,
    quantity: 10,
    paymentOutcome: "FAILS",
    categoryId: "default-cat-desk",
  },
  {
    id: "default-wrist-rest",
    nameAr: "مسند معصم مريح",
    nameEn: "Ergonomic Wrist Rest",
    descriptionAr:
      "وسادة مبطنة توضع أسفل لوحة المفاتيح، تدعم معصميك في وضعية طبيعية أثناء الكتابة.",
    descriptionEn:
      "A cushioned pad that sits below your keyboard, supporting your wrists in a neutral position while you type.",
    images: ["/products/ergonomic_wrist_rest.jpg", "/products/vertical_mouse_with_wrist_rest.jpg"],
    priceBeforeSar: 59,
    priceAfterSar: null,
    quantity: 50,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
  },
  {
    id: "default-pomodoro-timer-cube",
    nameAr: "مكعب مؤقت بومودورو",
    nameEn: "Pomodoro Timer Cube",
    descriptionAr:
      "مكعب مؤقت يبدأ العد بمجرد قلبه، بمدة زمنية محددة مسبقًا على كل وجه، مصمم لمساعدتك على التركيز خلال فترات عمل قصيرة.",
    descriptionEn:
      "A flip-to-start timer cube with a preset time on each face, designed to help you stay focused in short work sprints.",
    images: [
      "/products/pomodoro_desk_laptop.png",
      "/products/pomodoro_wide_desk.png",
      "/products/pomodoro_mug_notebook.png",
    ],
    priceBeforeSar: 89,
    priceAfterSar: 69,
    quantity: 30,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
  },
  {
    id: "default-smart-water-bottle",
    nameAr: "زجاجة مياه ذكية",
    nameEn: "Smart Water Bottle",
    descriptionAr:
      "زجاجة تتتبّع كمية المياه التي تشربها وتذكّرك بلطف بضرورة الحفاظ على ترطيب جسمك طوال اليوم.",
    descriptionEn:
      "A bottle that tracks how much you drink and gently reminds you to stay hydrated throughout the day.",
    images: [
      "/products/smart_water_bottle_sunset.jpg",
      "/products/smart_water_bottle_trio.jpg",
      "/products/smart_water_bottle_tiles.jpg",
      "/products/smart_water_bottle_ivy.jpg",
      "/products/smart_water_bottle_dispenser.jpg",
    ],
    priceBeforeSar: 159,
    priceAfterSar: null,
    quantity: 0,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-smart-home",
  },
  {
    id: "default-magnetic-speed-cube",
    nameAr: "مكعب سرعة مغناطيسي",
    nameEn: "Magnetic Speed Cube",
    descriptionAr:
      "مكعب ألغاز 3×3 مزوّد بمغناطيسات داخلية لحركات أكثر سلاسة ودقة، وهو مفضل لدى هواة حل المكعبات بسرعة.",
    descriptionEn:
      "A 3x3 puzzle cube with internal magnets for smoother, more precise turns, popular with speedcubing enthusiasts.",
    images: [
      "/products/magnetic_speed_cube_hero.jpg",
      "/products/magnetic_speed_cube_isometric.jpg",
      "/products/magnetic_speed_cube_desk.jpg",
      "/products/magnetic_speed_cube_twisting.jpg",
    ],
    priceBeforeSar: 99,
    priceAfterSar: 79,
    quantity: 40,
    paymentOutcome: "FAILS",
    categoryId: "default-cat-decorative",
  },
  {
    id: "default-notebook",
    nameAr: "دفتر بغلاف مقوى بسيط",
    nameEn: "Minimalist Hardcover Notebook",
    descriptionAr:
      "دفتر بغلاف مقوى وصفحات بيضاء ناعمة بلا خطوط، يمنحك مساحة هادئة لتدوين الملاحظات أو الرسم أو كتابة اليوميات.",
    descriptionEn:
      "A clean, unlined hardcover notebook with soft white pages — a quiet, distraction-free space for notes, sketches, or journaling.",
    images: [
      "/products/notebook_standing.jpg",
      "/products/notebook_open_pages.jpg",
      "/products/notebook_side_profile.jpg",
      "/products/notebook_stacked.jpg",
    ],
    priceBeforeSar: 75,
    priceAfterSar: 59,
    quantity: 45,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
  },
  {
    id: "default-notepad",
    nameAr: "أوراق ملاحظات مكتبية بيضاء",
    nameEn: "Blank Desk Notepad",
    descriptionAr:
      "مجموعة أوراق بيضاء ناعمة وبسيطة لتدوين الملاحظات السريعة أو الرسم أو قوائم المهام، النوع الذي يحتاجه كل مكتب.",
    descriptionEn:
      "A simple stack of smooth blank sheets for quick notes, sketches, or to-do lists — the kind of plain paper every desk could use.",
    images: [
      "/products/notepad_with_marker.jpg",
      "/products/notepad_desk_succulent.jpg",
      "/products/notepad_with_clips.jpg",
      "/products/notepad_with_confetti.jpg",
    ],
    priceBeforeSar: 39,
    priceAfterSar: null,
    quantity: 60,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
    demoFlaky: true,
  },
  {
    id: "default-usb-hub",
    nameAr: "موزع USB-C سباعي المنافذ",
    nameEn: "7-in-1 USB-C Hub",
    descriptionAr:
      "موزع منافذ مدمج يضيف أربعة منافذ USB 3.0 ومنفذي USB-C ومنفذ شحن Lightning إلى حاسوبك المحمول أو شاشتك، ليبقي كل كابلاتك في متناول يدك على المكتب.",
    descriptionEn:
      "A compact 7-port hub that adds four USB 3.0 ports, two USB-C ports, and a Lightning charging port to your laptop or monitor — keeping every cable within easy reach on your desk.",
    images: ["/products/usb-hub-main-1.png", "/products/usb-hub-2.png", "/products/usb-hub-3.png"],
    priceBeforeSar: 149,
    priceAfterSar: 119,
    quantity: 28,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
  },
  {
    id: "default-wireless-microphone",
    nameAr: "ميكروفون لاسلكي بمشبك",
    nameEn: "Wireless Lavalier Microphone",
    descriptionAr:
      "ميكروفون لاسلكي بمشبك يأتي مع مستقبل USB-C. ثبّته على الياقة، وصِّل المستقبل بالحاسوب المحمول أو الهاتف، وابدأ بتسجيل صوت واضح للمقابلات والمكالمات ومقاطع الفيديو. يأتي مع علبة شحن مدمجة.",
    descriptionEn:
      "A clip-on wireless microphone with a USB-C receiver — clip it to a collar, plug the receiver into a laptop or phone, and start recording clear audio for interviews, calls, or videos. Comes with a compact charging case.",
    images: ["/products/wireless-microphone-2.png", "/products/wireless-microphone-usb-3.png"],
    priceBeforeSar: 349,
    priceAfterSar: 279,
    quantity: 16,
    paymentOutcome: "SUCCEEDS",
    categoryId: "default-cat-desk",
  },
];

export const DEFAULT_PRODUCTS: CatalogProduct[] = SEED.map((p) => ({
  ...p,
  stockStatus: deriveStockStatus(p.quantity, null),
  isStatic: true,
}));
