import { describe, expect, it } from "vitest";
import {
  convertFromSar,
  formatAmount,
  getDiscountPercent,
  getEffectivePriceSar,
  isCurrency,
} from "./currency";

describe("currency conversion", () => {
  const rates = { sarToEgp: 13.05, sarToQar: 0.97 };

  it("passes SAR through unchanged (rounded)", () => {
    expect(convertFromSar(100, "SAR", rates)).toBe(100);
  });

  it("converts to EGP using the configured rate", () => {
    expect(convertFromSar(100, "EGP", rates)).toBeCloseTo(1305, 5);
  });

  it("converts to QAR using the configured rate", () => {
    expect(convertFromSar(100, "QAR", rates)).toBeCloseTo(97, 5);
  });

  it("rounds to 2 decimals without float artifacts", () => {
    // A value picked to expose classic 0.1 + 0.2-style float drift.
    expect(convertFromSar(1, "EGP", { sarToEgp: 1.005, sarToQar: 1 })).toBe(1.01);
  });

  it("produces the same result regardless of call order (no shared mutable state)", () => {
    const a = convertFromSar(250.5, "EGP", rates);
    const b = convertFromSar(75.25, "QAR", rates);
    const aAgain = convertFromSar(250.5, "EGP", rates);
    expect(aAgain).toBe(a);
    expect(b).not.toBe(a);
  });

  it("formats just the numeric amount, with no currency identifier", () => {
    expect(formatAmount(1234.5, "en")).toBe("1,234.50");
  });

  it("recognizes only the 3 supported currencies", () => {
    expect(isCurrency("SAR")).toBe(true);
    expect(isCurrency("EGP")).toBe(true);
    expect(isCurrency("QAR")).toBe(true);
    expect(isCurrency("USD")).toBe(false);
  });
});

describe("discount helpers", () => {
  it("uses the discounted price as the effective price when set", () => {
    expect(getEffectivePriceSar({ priceBeforeSar: 100, priceAfterSar: 80 })).toBe(80);
  });

  it("falls back to the base price when there is no discount", () => {
    expect(getEffectivePriceSar({ priceBeforeSar: 100, priceAfterSar: null })).toBe(100);
  });

  it("computes a whole-percent discount", () => {
    expect(getDiscountPercent(100, 75)).toBe(25);
  });

  it("returns null when there is no discount", () => {
    expect(getDiscountPercent(100, null)).toBeNull();
  });

  it("returns null when the 'discounted' price isn't actually lower", () => {
    expect(getDiscountPercent(100, 120)).toBeNull();
    expect(getDiscountPercent(100, 100)).toBeNull();
  });
});
