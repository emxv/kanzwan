import { describe, expect, it } from "vitest";
import {
  calculateCardFeeSar,
  detectCardNetwork,
  evaluatePayment,
  formatCardNumberInput,
  formatCvvInput,
  formatExpiryInput,
  generateOrderReference,
  getCardFeePercent,
  getDeclineReasonForProduct,
  isCardFormValid,
  luhnCheck,
  validateCardForm,
} from "./payment";

function futureExpiry(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 2);
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear() % 100).padStart(2, "0")}`;
}

function pastExpiry(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear() % 100).padStart(2, "0")}`;
}

describe("luhnCheck", () => {
  it("accepts known-valid test card numbers", () => {
    expect(luhnCheck("4242424242424242")).toBe(true);
    expect(luhnCheck("5555555555554444")).toBe(true);
  });

  it("rejects a number with a corrupted check digit", () => {
    expect(luhnCheck("4242424242424241")).toBe(false);
  });

  it("rejects non-digit input", () => {
    expect(luhnCheck("")).toBe(false);
    expect(luhnCheck("abcd")).toBe(false);
  });
});

describe("validateCardForm", () => {
  const validCard = {
    cardholderName: "Ahmed Ali",
    cardNumber: "4242 4242 4242 4242",
    expiry: futureExpiry(),
    cvv: "123",
  };

  it("accepts a fully valid card", () => {
    const errors = validateCardForm(validCard);
    expect(isCardFormValid(errors)).toBe(true);
  });

  it("flags an empty cardholder name as required", () => {
    const errors = validateCardForm({ ...validCard, cardholderName: "  " });
    expect(errors.cardholderName).toBe("required");
  });

  it("flags a card number that fails the Luhn check", () => {
    const errors = validateCardForm({ ...validCard, cardNumber: "4242424242424241" });
    expect(errors.cardNumber).toBe("invalid");
  });

  it("flags an expired date", () => {
    const errors = validateCardForm({ ...validCard, expiry: pastExpiry() });
    expect(errors.expiry).toBe("invalid");
  });

  it("flags an out-of-range month", () => {
    const errors = validateCardForm({ ...validCard, expiry: "13/30" });
    expect(errors.expiry).toBe("invalid");
  });

  it("flags a CVV of the wrong length", () => {
    expect(validateCardForm({ ...validCard, cvv: "12" }).cvv).toBe("invalid");
    expect(validateCardForm({ ...validCard, cvv: "12345" }).cvv).toBe("invalid");
  });

  it("rejects a 4-digit CVV — this gateway only ever asks for 3", () => {
    expect(validateCardForm({ ...validCard, cvv: "1234" }).cvv).toBe("invalid");
  });

  it("accepts a 3-digit CVV", () => {
    expect(validateCardForm({ ...validCard, cvv: "123" }).cvv).toBeUndefined();
  });
});

describe("card network detection + fees", () => {
  const feeConfig = { visaFeePercent: 5, mastercardFeePercent: 3 };

  it("detects Visa from a leading 4", () => {
    expect(detectCardNetwork("4242424242424242")).toBe("VISA");
  });

  it("detects Mastercard from the 51-55 range", () => {
    expect(detectCardNetwork("5555555555554444")).toBe("MASTERCARD");
  });

  it("detects Mastercard from the newer 2221-2720 range", () => {
    expect(detectCardNetwork("2223000048400011")).toBe("MASTERCARD");
  });

  it("falls back to OTHER for anything else", () => {
    expect(detectCardNetwork("340000000000009")).toBe("OTHER"); // Amex-style
  });

  it("applies the configured percent per network", () => {
    expect(getCardFeePercent("VISA", feeConfig)).toBe(5);
    expect(getCardFeePercent("MASTERCARD", feeConfig)).toBe(3);
    expect(getCardFeePercent("OTHER", feeConfig)).toBe(0);
  });

  it("computes and rounds the fee amount", () => {
    expect(calculateCardFeeSar(100, 5)).toBe(5);
    expect(calculateCardFeeSar(33.33, 3)).toBeCloseTo(1, 2);
  });
});

describe("evaluatePayment", () => {
  const succeeding = { refId: "default-prod-01", nameAr: "أ", nameEn: "A", paymentOutcome: "SUCCEEDS" as const };
  const failing = { refId: "default-prod-04", nameAr: "ب", nameEn: "B", paymentOutcome: "FAILS" as const };

  it("succeeds when every item succeeds", () => {
    const result = evaluatePayment([succeeding]);
    expect(result.success).toBe(true);
    expect(result.failedItems).toHaveLength(0);
  });

  it("fails the whole order if any single item is flagged to fail", () => {
    const result = evaluatePayment([succeeding, failing]);
    expect(result.success).toBe(false);
    expect(result.failedItems.map((i) => i.refId)).toEqual(["default-prod-04"]);
  });

  it("is deterministic: the same failing product always gets the same decline reason", () => {
    const a = getDeclineReasonForProduct("default-prod-04");
    const b = getDeclineReasonForProduct("default-prod-04");
    expect(a.code).toBe(b.code);
  });
});

describe("generateOrderReference", () => {
  it("produces a KZ-prefixed reference of the expected shape", () => {
    const ref = generateOrderReference();
    expect(ref).toMatch(/^KZ-[A-Z0-9]{8}$/);
  });
});

describe("formatCardNumberInput", () => {
  it("groups digits in 4s separated by spaces", () => {
    expect(formatCardNumberInput("4242424242424242")).toBe("4242 4242 4242 4242");
  });

  it("strips non-digit characters typed or pasted in", () => {
    expect(formatCardNumberInput("4242-4242 4242.4242")).toBe("4242 4242 4242 4242");
  });

  it("caps at 19 digits, the longest valid PAN", () => {
    expect(formatCardNumberInput("1".repeat(30))).toBe("1111 1111 1111 1111 111");
  });
});

describe("formatExpiryInput", () => {
  it("inserts the slash after the month once 2 digits are typed", () => {
    expect(formatExpiryInput("03")).toBe("03");
    expect(formatExpiryInput("039")).toBe("03/9");
    expect(formatExpiryInput("0399")).toBe("03/99");
  });

  it("clamps a month over 12 down to 12", () => {
    expect(formatExpiryInput("13")).toBe("12");
  });

  it("clamps 00 up to 01", () => {
    expect(formatExpiryInput("00")).toBe("01");
  });

  it("strips non-digits and caps at 4 digits total", () => {
    expect(formatExpiryInput("1a2/34b56")).toBe("12/34");
  });
});

describe("formatCvvInput", () => {
  it("strips non-digits and caps at 3 digits", () => {
    expect(formatCvvInput("1a2b3c4d")).toBe("123");
  });
});
