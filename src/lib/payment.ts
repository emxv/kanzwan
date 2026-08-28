/**
 * Dummy payment gateway logic. No real card data is ever transmitted or
 * stored — this module only validates card-shaped input and decides a
 * deterministic success/decline outcome based on each product's
 * `paymentOutcome` flag. Validation runs on both the client (for inline
 * feedback) and the server (source of truth) by importing this same module,
 * so the rules can never drift between the two.
 */

export interface CardFormInput {
  cardholderName: string;
  cardNumber: string;
  expiry: string; // "MM/YY"
  cvv: string;
}

export type CardFieldError = "required" | "invalid";

export interface CardFormErrors {
  cardholderName?: CardFieldError;
  cardNumber?: CardFieldError;
  expiry?: CardFieldError;
  cvv?: CardFieldError;
}

export function normalizeCardNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function luhnCheck(digits: string): boolean {
  if (digits.length === 0) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function validateExpiry(raw: string): boolean {
  const match = /^\s*(\d{2})\s*\/\s*(\d{2})\s*$/.exec(raw);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export function validateCardForm(input: CardFormInput): CardFormErrors {
  const errors: CardFormErrors = {};

  if (!input.cardholderName.trim()) {
    errors.cardholderName = "required";
  }

  const digits = normalizeCardNumber(input.cardNumber);
  if (digits.length < 13 || digits.length > 19 || !luhnCheck(digits)) {
    errors.cardNumber = "invalid";
  }

  if (!validateExpiry(input.expiry)) {
    errors.expiry = "invalid";
  }

  if (!/^\d{3}$/.test(input.cvv.trim())) {
    errors.cvv = "invalid";
  }

  return errors;
}

export function isCardFormValid(errors: CardFormErrors): boolean {
  return Object.keys(errors).length === 0;
}

// --- Live input formatting -----------------------------------------------
//
// Pure formatters applied on every keystroke in the checkout form: strip
// anything that isn't a digit, cap length, and (for expiry) auto-insert the
// "/" and clamp the month so the field can't hold something like "99/40".

/** "4242424242424242" -> "4242 4242 4242 4242", capped at 19 digits (the longest valid PAN). */
export function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 19);
  return (digits.match(/.{1,4}/g) ?? []).join(" ");
}

/** "0399" -> "03/99"; clamps a 00 or >12 month to 01/12 as soon as it's fully typed. */
export function formatExpiryInput(raw: string): string {
  let digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 2) {
    let month = Number(digits.slice(0, 2));
    if (month === 0) month = 1;
    if (month > 12) month = 12;
    digits = String(month).padStart(2, "0") + digits.slice(2);
  }
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

/** Digits only, capped at exactly 3 — this gateway never asks for Amex-style 4-digit CVVs. */
export function formatCvvInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 3);
}

// --- Deterministic decline outcomes -----------------------------------

export interface DeclineReason {
  code: string;
  httpStatus: 400;
  messageEn: string;
  messageAr: string;
}

/** Modeled on plausible real gateway decline responses (e.g. Stripe-style codes). */
const DECLINE_REASONS: DeclineReason[] = [
  {
    code: "card_declined",
    httpStatus: 400,
    messageEn: "The card was declined by the issuing bank.",
    messageAr: "تم رفض البطاقة من قبل البنك المُصدر.",
  },
  {
    code: "insufficient_funds",
    httpStatus: 400,
    messageEn: "The card has insufficient funds for this transaction.",
    messageAr: "لا يوجد رصيد كافٍ على البطاقة لإتمام هذه العملية.",
  },
  {
    code: "do_not_honor",
    httpStatus: 400,
    messageEn: "The issuing bank returned a “do not honor” response.",
    messageAr: "أعاد البنك المُصدر استجابة برفض العملية (do not honor).",
  },
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** Same failing product always maps to the same decline reason. */
export function getDeclineReasonForProduct(productId: string): DeclineReason {
  return DECLINE_REASONS[hashString(productId) % DECLINE_REASONS.length];
}

export interface PaymentLineItem {
  refId: string;
  nameAr: string;
  nameEn: string;
  paymentOutcome: "SUCCEEDS" | "FAILS";
}

export interface FailedLineItem {
  refId: string;
  nameAr: string;
  nameEn: string;
  reason: DeclineReason;
}

export interface PaymentEvaluation {
  success: boolean;
  failedItems: FailedLineItem[];
}

/** If ANY item in the order is flagged to fail, the entire order fails. */
export function evaluatePayment(items: PaymentLineItem[]): PaymentEvaluation {
  const failedItems = items
    .filter((item) => item.paymentOutcome === "FAILS")
    .map((item) => ({
      refId: item.refId,
      nameAr: item.nameAr,
      nameEn: item.nameEn,
      reason: getDeclineReasonForProduct(item.refId),
    }));
  return { success: failedItems.length === 0, failedItems };
}

const ORDER_REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars, 32 total

/**
 * This reference is also the unauthenticated lookup key for the order
 * confirmation page (see orders.ts), which shows the customer's name/email/
 * phone/address — so it needs to be unguessable, not just unique.
 * `crypto.getRandomValues` is a Web Crypto API global available in both the
 * browser and Node (no import needed, unlike `node:crypto`, which would
 * break this file's client bundle since it's also imported by the checkout
 * form). 256 % 32 === 0, so `byte % ORDER_REF_CHARS.length` is exactly
 * uniform with no modulo bias.
 */
export function generateOrderReference(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let ref = "";
  for (let i = 0; i < bytes.length; i++) {
    ref += ORDER_REF_CHARS[bytes[i] % ORDER_REF_CHARS.length];
  }
  return `KZ-${ref}`;
}

// --- Card network surcharge --------------------------------------------
//
// A dummy-gateway-appropriate approximation of real card-brand detection:
// Visa numbers start with 4; Mastercard numbers start with 51-55 or the
// newer 2221-2720 range. Anything else (Amex, unrecognized, etc.) is
// "OTHER" and carries no fee.

export type CardNetwork = "VISA" | "MASTERCARD" | "OTHER";

export function detectCardNetwork(cardNumber: string): CardNetwork {
  const digits = normalizeCardNumber(cardNumber);
  if (/^4/.test(digits)) return "VISA";
  if (/^5[1-5]/.test(digits)) return "MASTERCARD";
  const prefix4 = Number(digits.slice(0, 4));
  if (prefix4 >= 2221 && prefix4 <= 2720) return "MASTERCARD";
  return "OTHER";
}

export interface CardFeeConfig {
  visaFeePercent: number;
  mastercardFeePercent: number;
}

/** Admin-configurable surcharge percent for a detected network (0 for anything else). */
export function getCardFeePercent(network: CardNetwork, config: CardFeeConfig): number {
  if (network === "VISA") return config.visaFeePercent;
  if (network === "MASTERCARD") return config.mastercardFeePercent;
  return 0;
}

/** Fee amount in SAR, rounded to 2 decimals — same rounding rule as currency.ts. */
export function calculateCardFeeSar(subtotalSar: number, feePercent: number): number {
  return Math.round((subtotalSar * (feePercent / 100) + Number.EPSILON) * 100) / 100;
}
