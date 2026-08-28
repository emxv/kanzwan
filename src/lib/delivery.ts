import type { Currency } from "./currency";

/**
 * Delivery is only available to the 3 countries this store's currencies
 * correspond to. City selection is constrained to fixed, exhaustive lists
 * (every governorate/region/municipality, not a "some cities + Other"
 * shortlist) so it can drive delivery fee + card fee waiver logic
 * unambiguously — see resolveDeliveryZone below.
 */

export const COUNTRIES = ["EGYPT", "SAUDI_ARABIA", "QATAR"] as const;
export type Country = (typeof COUNTRIES)[number];

export function isCountry(value: string): value is Country {
  return (COUNTRIES as readonly string[]).includes(value);
}

export const COUNTRY_CURRENCY: Record<Country, Currency> = {
  EGYPT: "EGP",
  SAUDI_ARABIA: "SAR",
  QATAR: "QAR",
};

export const CURRENCY_COUNTRY: Record<Currency, Country> = {
  EGP: "EGYPT",
  SAR: "SAUDI_ARABIA",
  QAR: "QATAR",
};

/** International dial code prefix, autofilled into the phone field once on load — see checkout-form.tsx. */
export const CURRENCY_DIAL_CODE: Record<Currency, string> = {
  EGP: "+20",
  SAR: "+966",
  QAR: "+974",
};

/** All 27 Egyptian governorates. */
export const EGYPT_CITIES = [
  "Cairo",
  "Giza",
  "Alexandria",
  "Qalyubia",
  "Port Said",
  "Suez",
  "Dakahlia",
  "Sharqia",
  "Gharbia",
  "Monufia",
  "Beheira",
  "Kafr El Sheikh",
  "Damietta",
  "Ismailia",
  "Faiyum",
  "Beni Suef",
  "Minya",
  "Asyut",
  "Sohag",
  "Qena",
  "Luxor",
  "Aswan",
  "Red Sea",
  "New Valley",
  "Matrouh",
  "North Sinai",
  "South Sinai",
] as const;

/** Major Saudi cities. */
export const SAUDI_CITIES = [
  "Riyadh",
  "Jeddah",
  "Makkah",
  "Madinah",
  "Dammam",
  "Khobar",
  "Dhahran",
  "Taif",
  "Tabuk",
  "Buraidah",
  "Unaizah",
  "Khamis Mushait",
  "Abha",
  "Hail",
  "Najran",
  "Jubail",
  "Yanbu",
  "Al Kharj",
  "Jazan",
  "Sakaka",
  "Arar",
  "Qatif",
  "Hofuf",
  "Baha",
] as const;

/** All 8 Qatari municipalities. */
export const QATAR_CITIES = [
  "Doha",
  "Al Rayyan",
  "Al Wakrah",
  "Al Khor",
  "Umm Salal",
  "Al Daayen",
  "Al Shamal",
  "Al Shahaniya",
] as const;

export function citiesForCountry(country: Country): readonly string[] {
  if (country === "EGYPT") return EGYPT_CITIES;
  if (country === "SAUDI_ARABIA") return SAUDI_CITIES;
  return QATAR_CITIES;
}

export type DeliveryZone =
  | "EGYPT_CAIRO"
  | "EGYPT_OTHER"
  | "SAUDI_HARAMAIN"
  | "SAUDI_OTHER"
  | "QATAR_STANDARD";

/** Qatar has no city-based distinction, so any city value resolves the same zone. */
export function resolveDeliveryZone(country: Country, city: string): DeliveryZone {
  if (country === "EGYPT") return city === "Cairo" ? "EGYPT_CAIRO" : "EGYPT_OTHER";
  if (country === "SAUDI_ARABIA") {
    if (city === "Makkah" || city === "Madinah") return "SAUDI_HARAMAIN";
    return "SAUDI_OTHER";
  }
  return "QATAR_STANDARD";
}

/** Makkah, Madinah, and Qatar orders are not charged the Visa/Mastercard fee. */
export function isCardFeeWaived(zone: DeliveryZone): boolean {
  return zone === "SAUDI_HARAMAIN" || zone === "QATAR_STANDARD";
}

export interface DeliveryFeeConfig {
  egyptCairoSar: number;
  egyptOtherSar: number;
  saudiHaramainSar: number;
  saudiOtherSar: number;
  qatarSar: number;
}

export function getDeliveryFeeSar(zone: DeliveryZone, config: DeliveryFeeConfig): number {
  switch (zone) {
    case "EGYPT_CAIRO":
      return config.egyptCairoSar;
    case "EGYPT_OTHER":
      return config.egyptOtherSar;
    case "SAUDI_HARAMAIN":
      return config.saudiHaramainSar;
    case "SAUDI_OTHER":
      return config.saudiOtherSar;
    case "QATAR_STANDARD":
      return config.qatarSar;
  }
}
