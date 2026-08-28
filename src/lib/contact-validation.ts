export type ContactFieldError = "required" | "invalid";
export type ContactFieldErrors = Partial<
  Record<"customerName" | "customerEmail" | "customerPhone" | "addressLine" | "city" | "country", ContactFieldError>
>;

export interface ContactFieldsInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  country: string;
}

export const NAME_MIN_LENGTH = 3;
export const ADDRESS_MIN_LENGTH = 3;
export const PHONE_MIN_DIGITS = 7;
export const PHONE_MAX_DIGITS = 15; // matches the E.164 international maximum

// Practical, widely-used pattern: rejects spaces/unicode/stray "@"s while
// still accepting every realistic address.
const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
// Digits and spaces, with an optional single leading "+" for a dial code.
const PHONE_RE = /^\+?[0-9 ]+$/;

/** Shared by the checkout form (instant client-side feedback) and submitOrder (authoritative server-side check on the same rules) — one source of truth for what counts as a valid contact field. */
export function validateContactFields(input: ContactFieldsInput): ContactFieldErrors {
  const errors: ContactFieldErrors = {};

  const name = input.customerName.trim();
  if (!name) errors.customerName = "required";
  else if (name.length < NAME_MIN_LENGTH) errors.customerName = "invalid";

  const email = input.customerEmail.trim();
  if (!email) errors.customerEmail = "required";
  else if (!EMAIL_RE.test(email)) errors.customerEmail = "invalid";

  const phone = input.customerPhone.trim();
  const phoneDigitCount = (phone.match(/\d/g) ?? []).length;
  if (!phone) errors.customerPhone = "required";
  else if (!PHONE_RE.test(phone) || phoneDigitCount < PHONE_MIN_DIGITS || phoneDigitCount > PHONE_MAX_DIGITS) {
    errors.customerPhone = "invalid";
  }

  const address = input.addressLine.trim();
  if (!address) errors.addressLine = "required";
  else if (address.length < ADDRESS_MIN_LENGTH) errors.addressLine = "invalid";

  if (!input.city.trim()) errors.city = "required";
  if (!input.country.trim()) errors.country = "required";

  return errors;
}

/** Keeps only digits, spaces, and a single leading "+", capping the total digit count at PHONE_MAX_DIGITS as the customer types. */
export function formatPhoneInput(raw: string): string {
  let digitCount = 0;
  let result = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "+" && i === 0) {
      result += ch;
    } else if (ch >= "0" && ch <= "9") {
      if (digitCount >= PHONE_MAX_DIGITS) continue;
      digitCount++;
      result += ch;
    } else if (ch === " ") {
      result += ch;
    }
  }
  return result;
}
