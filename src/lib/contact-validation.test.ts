import { describe, expect, it } from "vitest";
import { formatPhoneInput, validateContactFields, type ContactFieldsInput } from "./contact-validation";

function makeInput(overrides: Partial<ContactFieldsInput> = {}): ContactFieldsInput {
  return {
    customerName: "Jane Doe",
    customerEmail: "jane@example.com",
    customerPhone: "+20 1012345678",
    addressLine: "123 Main Street",
    city: "Cairo",
    country: "EGYPT",
    ...overrides,
  };
}

describe("validateContactFields", () => {
  it("accepts a fully valid input", () => {
    expect(validateContactFields(makeInput())).toEqual({});
  });

  describe("customerName", () => {
    it("requires a name", () => {
      expect(validateContactFields(makeInput({ customerName: "  " })).customerName).toBe("required");
    });

    it("rejects a name shorter than 3 characters", () => {
      expect(validateContactFields(makeInput({ customerName: "Al" })).customerName).toBe("invalid");
    });

    it("accepts a 3-character Arabic name", () => {
      expect(validateContactFields(makeInput({ customerName: "علي" })).customerName).toBeUndefined();
    });
  });

  describe("customerEmail", () => {
    it("requires an email", () => {
      expect(validateContactFields(makeInput({ customerEmail: "" })).customerEmail).toBe("required");
    });

    it("rejects an email with unsupported characters", () => {
      expect(validateContactFields(makeInput({ customerEmail: "jane doe@example.com" })).customerEmail).toBe(
        "invalid",
      );
    });

    it("rejects an email missing a top-level domain", () => {
      expect(validateContactFields(makeInput({ customerEmail: "jane@example" })).customerEmail).toBe("invalid");
    });

    it("accepts a valid email with a plus tag", () => {
      expect(validateContactFields(makeInput({ customerEmail: "jane+orders@example.co.uk" })).customerEmail).toBe(
        undefined,
      );
    });
  });

  describe("customerPhone", () => {
    it("requires a phone number", () => {
      expect(validateContactFields(makeInput({ customerPhone: "" })).customerPhone).toBe("required");
    });

    it("rejects letters in the phone number", () => {
      expect(validateContactFields(makeInput({ customerPhone: "+20 12abc5678" })).customerPhone).toBe("invalid");
    });

    it("rejects a phone number that's too short", () => {
      expect(validateContactFields(makeInput({ customerPhone: "+20 123" })).customerPhone).toBe("invalid");
    });

    it("rejects a phone number over the max digit count", () => {
      expect(validateContactFields(makeInput({ customerPhone: "+201234567890123456" })).customerPhone).toBe(
        "invalid",
      );
    });
  });

  describe("addressLine", () => {
    it("requires an address", () => {
      expect(validateContactFields(makeInput({ addressLine: "" })).addressLine).toBe("required");
    });

    it("rejects an address shorter than 3 characters", () => {
      expect(validateContactFields(makeInput({ addressLine: "Al" })).addressLine).toBe("invalid");
    });

    it("accepts a 3-character Arabic address", () => {
      expect(validateContactFields(makeInput({ addressLine: "شقة" })).addressLine).toBeUndefined();
    });
  });

  it("requires city and country", () => {
    const errors = validateContactFields(makeInput({ city: "", country: "" }));
    expect(errors.city).toBe("required");
    expect(errors.country).toBe("required");
  });
});

describe("formatPhoneInput", () => {
  it("strips letters and symbols other than a leading plus", () => {
    expect(formatPhoneInput("+20 abc123-456")).toBe("+20 123456");
  });

  it("only allows a leading plus, dropping any later ones", () => {
    expect(formatPhoneInput("+20+123+456")).toBe("+20123456");
  });

  it("caps the total digit count at the max", () => {
    const formatted = formatPhoneInput("+201234567890123456789");
    const digitCount = (formatted.match(/\d/g) ?? []).length;
    expect(digitCount).toBe(15);
  });
});
