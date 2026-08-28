import { describe, expect, it } from "vitest";
import {
  COUNTRIES,
  COUNTRY_CURRENCY,
  CURRENCY_COUNTRY,
  getDeliveryFeeSar,
  isCardFeeWaived,
  isCountry,
  resolveDeliveryZone,
} from "./delivery";

const config = {
  egyptCairoSar: 4,
  egyptOtherSar: 5,
  saudiHaramainSar: 0,
  saudiOtherSar: 5,
  qatarSar: 5,
};

describe("resolveDeliveryZone", () => {
  it("resolves Cairo vs other Egyptian governorates", () => {
    expect(resolveDeliveryZone("EGYPT", "Cairo")).toBe("EGYPT_CAIRO");
    expect(resolveDeliveryZone("EGYPT", "Other")).toBe("EGYPT_OTHER");
    expect(resolveDeliveryZone("EGYPT", "Anything else")).toBe("EGYPT_OTHER");
  });

  it("resolves Makkah/Madinah vs the rest of Saudi Arabia", () => {
    expect(resolveDeliveryZone("SAUDI_ARABIA", "Makkah")).toBe("SAUDI_HARAMAIN");
    expect(resolveDeliveryZone("SAUDI_ARABIA", "Madinah")).toBe("SAUDI_HARAMAIN");
    expect(resolveDeliveryZone("SAUDI_ARABIA", "Other")).toBe("SAUDI_OTHER");
  });

  it("resolves Qatar to a single flat zone regardless of city", () => {
    expect(resolveDeliveryZone("QATAR", "Doha")).toBe("QATAR_STANDARD");
    expect(resolveDeliveryZone("QATAR", "")).toBe("QATAR_STANDARD");
  });
});

describe("getDeliveryFeeSar", () => {
  it("charges the reduced Cairo fee and the higher other-governorate fee", () => {
    expect(getDeliveryFeeSar("EGYPT_CAIRO", config)).toBe(4);
    expect(getDeliveryFeeSar("EGYPT_OTHER", config)).toBe(5);
  });

  it("waives delivery in Makkah/Madinah but not the rest of Saudi Arabia", () => {
    expect(getDeliveryFeeSar("SAUDI_HARAMAIN", config)).toBe(0);
    expect(getDeliveryFeeSar("SAUDI_OTHER", config)).toBe(5);
  });

  it("charges the flat Qatar fee", () => {
    expect(getDeliveryFeeSar("QATAR_STANDARD", config)).toBe(5);
  });
});

describe("isCardFeeWaived", () => {
  it("waives the card fee in Makkah/Madinah and Qatar", () => {
    expect(isCardFeeWaived("SAUDI_HARAMAIN")).toBe(true);
    expect(isCardFeeWaived("QATAR_STANDARD")).toBe(true);
  });

  it("does not waive the card fee elsewhere", () => {
    expect(isCardFeeWaived("EGYPT_CAIRO")).toBe(false);
    expect(isCardFeeWaived("EGYPT_OTHER")).toBe(false);
    expect(isCardFeeWaived("SAUDI_OTHER")).toBe(false);
  });
});

describe("country <-> currency mapping", () => {
  it("is a consistent bijection across the 3 delivery-eligible countries", () => {
    for (const country of COUNTRIES) {
      const currency = COUNTRY_CURRENCY[country];
      expect(CURRENCY_COUNTRY[currency]).toBe(country);
    }
  });

  it("isCountry only accepts the 3 delivery-eligible countries", () => {
    expect(isCountry("EGYPT")).toBe(true);
    expect(isCountry("FRANCE")).toBe(false);
  });
});
