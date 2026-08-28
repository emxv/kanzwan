import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_PRODUCTS } from "@/data/default-products";
import { convertFromSar, type CurrencyRates } from "@/lib/currency";
import {
  COUNTRY_CURRENCY,
  getDeliveryFeeSar,
  isCardFeeWaived,
  resolveDeliveryZone,
  type Country,
  type DeliveryFeeConfig,
} from "@/lib/delivery";
import {
  calculateCardFeeSar,
  detectCardNetwork,
  getCardFeePercent,
  getDeclineReasonForProduct,
  type CardFeeConfig,
} from "@/lib/payment";

const prisma = new PrismaClient();

const SEED_RATES: CurrencyRates = { sarToEgp: 13.05, sarToQar: 0.97 };
const SEED_FEE_CONFIG: CardFeeConfig = { visaFeePercent: 5, mastercardFeePercent: 3 };
const SEED_DELIVERY_CONFIG: DeliveryFeeConfig = {
  egyptCairoSar: 4,
  egyptOtherSar: 5,
  saudiHaramainSar: 0,
  saudiOtherSar: 5,
  qatarSar: 5,
};

async function main() {
  const adminUsername = process.env.ADMIN_SEED_USERNAME ?? "admin";
  const adminPassword = process.env.ADMIN_SEED_PASSWORD ?? "ChangeMe123!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.adminUser.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", username: adminUsername, passwordHash },
  });
  console.log(`Admin user ready: ${adminUsername}`);

  await prisma.adminSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" }, // lockout/order-limit/fee columns all fall back to their schema defaults
  });

  await prisma.currencyRate.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", sarToEgp: SEED_RATES.sarToEgp, sarToQar: SEED_RATES.sarToQar },
  });

  // A couple of admin-added (DB-backed) categories/products, to demonstrate
  // they merge with the static default catalog rather than replace it.
  await prisma.category.upsert({
    where: { id: "seed-cat-tech-accessories" },
    update: {},
    create: {
      id: "seed-cat-tech-accessories",
      nameAr: "إكسسوارات تقنية",
      nameEn: "Tech Accessories",
      bannerImageUrl: "/placeholders/category-desk.svg",
    },
  });
  await prisma.category.upsert({
    where: { id: "seed-cat-office-supplies" },
    update: {},
    create: {
      id: "seed-cat-office-supplies",
      nameAr: "مستلزمات مكتبية",
      nameEn: "Office Supplies",
      bannerImageUrl: "/placeholders/category-smart-home.svg",
    },
  });

  await prisma.product.upsert({
    where: { id: "seed-prod-wireless-charger" },
    update: {},
    create: {
      id: "seed-prod-wireless-charger",
      nameAr: "وسادة شحن لاسلكي",
      nameEn: "Wireless Charging Pad",
      descriptionAr: "وسادة شحن لاسلكية سريعة تناسب معظم الهواتف الذكية، بتصميم رفيع يناسب أي مكتب.",
      descriptionEn: "A fast wireless charging pad that fits most smartphones, in a slim design that suits any desk.",
      images: ["/placeholders/product-3.svg"],
      priceBeforeSar: 129,
      priceAfterSar: 99,
      quantity: 20,
      paymentOutcome: "SUCCEEDS",
      categoryId: "seed-cat-tech-accessories",
    },
  });
  await prisma.product.upsert({
    where: { id: "seed-prod-cable-organizer" },
    update: {},
    create: {
      id: "seed-prod-cable-organizer",
      nameAr: "طقم تنظيم الكابلات",
      nameEn: "Cable Organizer Set",
      descriptionAr: "مجموعة كليبسات ومشابك لتنظيم كابلات الشحن وأسلاك المكتب وإبقائها مرتبة.",
      descriptionEn: "A set of clips and sleeves for keeping charging cables and desk wires tidy.",
      images: ["/placeholders/product-6.svg"],
      priceBeforeSar: 45,
      priceAfterSar: null,
      quantity: 60,
      paymentOutcome: "SUCCEEDS",
      categoryId: "seed-cat-tech-accessories",
    },
  });
  await prisma.product.upsert({
    where: { id: "seed-prod-desk-mat" },
    update: {},
    create: {
      id: "seed-prod-desk-mat",
      nameAr: "حصيرة مكتب ممتدة",
      nameEn: "Extended Desk Mat",
      descriptionAr: "حصيرة مكتب كبيرة تغطي لوحة المفاتيح والماوس معًا، بسطح ناعم ومقاوم للانزلاق.",
      descriptionEn: "A large desk mat covering both keyboard and mouse, with a smooth, non-slip surface.",
      images: ["/placeholders/product-4.svg"],
      priceBeforeSar: 89,
      priceAfterSar: 69,
      quantity: 25,
      paymentOutcome: "SUCCEEDS",
      categoryId: "seed-cat-office-supplies",
    },
  });

  // Default landing sections. Left with no explicit item assignments, which
  // the storefront treats as "show everything available" for that type.
  await prisma.landingSection.upsert({
    where: { id: "seed-section-hero" },
    update: {},
    create: { id: "seed-section-hero", type: "HERO", visible: true, order: 0 },
  });
  await prisma.landingSection.upsert({
    where: { id: "seed-section-categories" },
    update: {},
    create: { id: "seed-section-categories", type: "CATEGORIES", visible: true, order: 1 },
  });
  await prisma.landingSection.upsert({
    where: { id: "seed-section-featured" },
    update: {},
    create: { id: "seed-section-featured", type: "FEATURED_PRODUCTS", visible: true, order: 2 },
  });
  await prisma.landingSection.upsert({
    where: { id: "seed-section-banners" },
    update: {},
    create: { id: "seed-section-banners", type: "BANNERS", visible: false, order: 3 },
  });

  await seedOrders();

  console.log("Seed complete.");
}

interface OrderSeed {
  id: string;
  productId: string;
  quantity: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine: string;
  country: Country;
  city: string;
  /** Only used to classify the card network below — never persisted. */
  cardNumber: string;
  daysAgo: number;
}

// One order per default product (8 succeed, 2 decline — same split as the
// static catalog itself), spread across all 3 delivery markets and zones so
// the admin orders list demonstrates every status/fee/waiver combination.
const ORDER_SEEDS: OrderSeed[] = [
  { id: "seed-order-01", productId: "default-robot-vacuum", quantity: 1, customerName: "Nourhan Adel", customerEmail: "nourhan.adel@example.com", customerPhone: "+201001234567", addressLine: "12 Talaat Harb St", country: "EGYPT", city: "Cairo", cardNumber: "4242424242424242", daysAgo: 1 },
  { id: "seed-order-02", productId: "default-levitating-gadget", quantity: 2, customerName: "Sarah Al-Otaibi", customerEmail: "sarah.alotaibi@example.com", customerPhone: "+966501234567", addressLine: "King Fahd Rd, Villa 4", country: "SAUDI_ARABIA", city: "Other", cardNumber: "5555555555554444", daysAgo: 1 },
  { id: "seed-order-03", productId: "default-standing-desk-converter", quantity: 1, customerName: "Fatima Al-Kaabi", customerEmail: "fatima.alkaabi@example.com", customerPhone: "+97455512345", addressLine: "Al Sadd St, Building 9", country: "QATAR", city: "Doha", cardNumber: "4111111111111111", daysAgo: 2 },
  { id: "seed-order-04", productId: "default-vertical-ergonomic-mouse", quantity: 1, customerName: "Mostafa Hassan", customerEmail: "mostafa.hassan@example.com", customerPhone: "+201123456789", addressLine: "5 El-Horreya Rd", country: "EGYPT", city: "Other", cardNumber: "5105105105105100", daysAgo: 2 },
  { id: "seed-order-05", productId: "default-monitor-light-bar", quantity: 1, customerName: "Abdullah Al-Ghamdi", customerEmail: "abdullah.alghamdi@example.com", customerPhone: "+966512345678", addressLine: "Ajyad St, Apt 2", country: "SAUDI_ARABIA", city: "Makkah", cardNumber: "4012888888881881", daysAgo: 3 },
  { id: "seed-order-06", productId: "default-portable-usbc-monitor", quantity: 1, customerName: "Mariam Youssef", customerEmail: "mariam.youssef@example.com", customerPhone: "+201234567890", addressLine: "22 Zamalek St", country: "EGYPT", city: "Cairo", cardNumber: "5200828282828210", daysAgo: 3 },
  { id: "seed-order-07", productId: "default-wrist-rest", quantity: 2, customerName: "Layla Hamdan", customerEmail: "layla.hamdan@example.com", customerPhone: "+966533456789", addressLine: "Prince Sultan Rd", country: "SAUDI_ARABIA", city: "Other", cardNumber: "4000056655665556", daysAgo: 4 },
  { id: "seed-order-08", productId: "default-pomodoro-timer-cube", quantity: 1, customerName: "Khalid Al-Harbi", customerEmail: "khalid.alharbi@example.com", customerPhone: "+966544567890", addressLine: "Quba Rd, Villa 11", country: "SAUDI_ARABIA", city: "Madinah", cardNumber: "4916338506082832", daysAgo: 4 },
  { id: "seed-order-09", productId: "default-smart-water-bottle", quantity: 1, customerName: "Noor Al-Sulaiti", customerEmail: "noor.alsulaiti@example.com", customerPhone: "+97466612345", addressLine: "Pearl Qatar, Tower 3", country: "QATAR", city: "Doha", cardNumber: "5313581000123430", daysAgo: 5 },
  { id: "seed-order-10", productId: "default-magnetic-speed-cube", quantity: 3, customerName: "Salma Ibrahim", customerEmail: "salma.ibrahim@example.com", customerPhone: "+201567891234", addressLine: "9 Maadi Corniche", country: "EGYPT", city: "Other", cardNumber: "4024007194349121", daysAgo: 5 },
];

async function seedOrders() {
  for (const seed of ORDER_SEEDS) {
    const product = DEFAULT_PRODUCTS.find((p) => p.id === seed.productId);
    if (!product) continue;

    const currency = COUNTRY_CURRENCY[seed.country];
    const unitPriceSar = product.priceAfterSar ?? product.priceBeforeSar;
    const subtotalSar = unitPriceSar * seed.quantity;

    const zone = resolveDeliveryZone(seed.country, seed.city);
    const deliveryFeeSar = getDeliveryFeeSar(zone, SEED_DELIVERY_CONFIG);
    const cardNetwork = detectCardNetwork(seed.cardNumber);
    const cardFeeWaived = isCardFeeWaived(zone);
    const feePercent = cardFeeWaived ? 0 : getCardFeePercent(cardNetwork, SEED_FEE_CONFIG);
    const feeAmountSar = calculateCardFeeSar(subtotalSar, feePercent);
    const totalSar = subtotalSar + feeAmountSar + deliveryFeeSar;

    const exchangeRate = currency === "SAR" ? null : currency === "EGP" ? SEED_RATES.sarToEgp : SEED_RATES.sarToQar;
    const totalInCurrency = convertFromSar(totalSar, currency, SEED_RATES);

    const isFail = product.paymentOutcome === "FAILS";
    const failureReason = isFail
      ? `${product.nameEn} (${getDeclineReasonForProduct(product.id).code})`
      : null;

    await prisma.order.upsert({
      where: { id: seed.id },
      update: {},
      create: {
        id: seed.id,
        reference: `KZ-SEED${seed.id.slice(-2)}`,
        status: isFail ? "FAILED" : "PAID",
        currency,
        subtotalSar,
        totalInCurrency,
        exchangeRate,
        cardNetwork,
        feePercent,
        feeAmountSar,
        deliveryFeeSar,
        customerName: seed.customerName,
        customerEmail: seed.customerEmail,
        customerPhone: seed.customerPhone,
        addressLine: seed.addressLine,
        city: seed.city,
        country: seed.country,
        failureReason,
        createdAt: new Date(Date.now() - seed.daysAgo * 24 * 60 * 60 * 1000),
        items: {
          create: [
            {
              productRefId: product.id,
              productId: null, // static product — no DB row to reference
              nameAr: product.nameAr,
              nameEn: product.nameEn,
              quantity: seed.quantity,
              unitPriceSar,
              paymentOutcome: product.paymentOutcome,
            },
          ],
        },
      },
    });
  }
  console.log(`Seeded ${ORDER_SEEDS.length} example orders.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
