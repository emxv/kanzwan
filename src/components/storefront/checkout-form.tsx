"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { InfoModal } from "@/components/info-modal";
import { cartSubtotalSar, useCartStore } from "@/lib/cart-store";
import type { Currency, CurrencyRates } from "@/lib/currency";
import {
  citiesForCountry,
  COUNTRIES,
  COUNTRY_CURRENCY,
  CURRENCY_COUNTRY,
  CURRENCY_DIAL_CODE,
  getDeliveryFeeSar,
  isCardFeeWaived,
  resolveDeliveryZone,
  type Country,
  type DeliveryFeeConfig,
} from "@/lib/delivery";
import {
  calculateCardFeeSar,
  detectCardNetwork,
  formatCardNumberInput,
  formatCvvInput,
  formatExpiryInput,
  getCardFeePercent,
  validateCardForm,
  type CardFeeConfig,
  type CardFormInput,
} from "@/lib/payment";
import { useCheckoutStatus } from "./db-status-provider";
import { Money } from "./money";
import { currencyLabel } from "./currency-mark";
import { Dropdown } from "./dropdown";
import { submitOrder, type CheckoutResult } from "@/lib/checkout-actions";
import { formatPhoneInput, validateContactFields } from "@/lib/contact-validation";
import { saveEphemeralOrder } from "@/lib/ephemeral-order";
import { useMounted } from "@/lib/use-mounted";

type TextContactField = "customerName" | "customerEmail" | "customerPhone" | "addressLine";

function defaultCityFor(country: Country): string {
  return citiesForCountry(country)[0];
}

/** "Kafr El Sheikh" -> "cityKafrElSheikh" — matches the keys in messages/*.json 1:1. */
function cityI18nKey(city: string): string {
  return (
    "city" +
    city
      .replace(/[^a-zA-Z]+/g, " ")
      .trim()
      .split(" ")
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join("")
  );
}

function countryLabel(t: ReturnType<typeof useTranslations<"checkout">>, country: Country): string {
  if (country === "EGYPT") return t("countryEgypt");
  if (country === "SAUDI_ARABIA") return t("countrySaudiArabia");
  return t("countryQatar");
}

const CARD_ICON: Record<"VISA" | "MASTERCARD", { src: string; alt: string }> = {
  VISA: { src: "/cards/visa.svg", alt: "Visa" },
  MASTERCARD: { src: "/cards/mastercard.svg", alt: "Mastercard" },
};

export function CheckoutForm({
  rates,
  feeConfig,
  deliveryConfig,
}: {
  rates: CurrencyRates;
  feeConfig: CardFeeConfig;
  deliveryConfig: DeliveryFeeConfig;
}) {
  const t = useTranslations("checkout");
  const tPayment = useTranslations("payment");
  const tPrivacy = useTranslations("privacy");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const { orderLimitReached } = useCheckoutStatus();

  const items = useCartStore((s) => s.items);
  const currency = useCartStore((s) => s.currency);
  const setCurrency = useCartStore((s) => s.setCurrency);
  const clearCart = useCartStore((s) => s.clear);

  // The cart's persisted currency only exists client-side — before
  // hydration, fall back to Egypt/EGP so server and client render the same
  // thing. mounted flips true after hydration via useSyncExternalStore.
  const mounted = useMounted();

  const [contact, setContact] = useState<Record<TextContactField, string>>({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    addressLine: "",
  });

  const [country, setCountry] = useState<Country>("EGYPT");
  const [city, setCity] = useState<string>(defaultCityFor("EGYPT"));
  const [syncNotice, setSyncNotice] = useState<{ currency: Currency; country: Country } | null>(null);

  // Country/currency are kept in sync in both directions, adjusted during
  // render (React's documented pattern for "state that tracks an external
  // value") rather than in an effect, which would cost an extra paint and
  // trip the set-state-in-effect lint rule. `prevCurrency` starts `null` so
  // the very first render where the cart's real (persisted) currency is
  // available — mounted flipping true — can be told apart from a genuine
  // later change: that first sync just seeds the matching country + its
  // default city with no notice, since it's hydration catching up rather
  // than something the customer did. A later mismatch (external currency
  // change) pulls the country into line and blanks the city so the
  // customer re-picks it for the new country; a later *match* (the country
  // dropdown caused this currency change itself, see applyCountryChange) is
  // a no-op here since both were already set together.
  const [prevCurrency, setPrevCurrency] = useState<Currency | null>(null);
  if (mounted && currency !== prevCurrency) {
    const expected = CURRENCY_COUNTRY[currency];
    const isFirstSync = prevCurrency === null;
    setPrevCurrency(currency);
    if (isFirstSync) {
      setCountry(expected);
      setCity(defaultCityFor(expected));
    } else if (country !== expected) {
      setCountry(expected);
      setCity("");
      setSyncNotice({ currency, country: expected });
    }
  }

  // The phone field is seeded with the currency's dial code once, the first
  // time it becomes available — if the customer changes currency later, the
  // phone number they've typed is left alone.
  const [phonePrefilled, setPhonePrefilled] = useState(false);
  if (mounted && !phonePrefilled) {
    setPhonePrefilled(true);
    if (!contact.customerPhone) {
      setContact((c) => ({ ...c, customerPhone: `${CURRENCY_DIAL_CODE[currency]} ` }));
    }
  }

  function applyCountryChange(next: Country) {
    setCountry(next);
    setCity(defaultCityFor(next));
    const nextCurrency = COUNTRY_CURRENCY[next];
    if (nextCurrency !== currency) {
      setCurrency(nextCurrency);
      setSyncNotice({ currency: nextCurrency, country: next });
    }
  }

  const [card, setCard] = useState<CardFormInput>({
    cardholderName: "",
    cardNumber: "",
    expiry: "",
    cvv: "",
  });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [infoModal, setInfoModal] = useState<"terms" | "privacy" | null>(null);

  // Warn on tab close/refresh once the customer has actually engaged with
  // the form (tracked via the existing `touched` state, not raw field
  // content — the phone field is auto-prefilled with a dial code on mount,
  // see below, so "any field non-empty" would fire immediately for every
  // visitor). This native dialog is the one browsers force to stay native;
  // it never fires on the in-app router.push navigation a successful
  // checkout itself performs, only on a real tab close/refresh/external nav.
  useEffect(() => {
    if (Object.keys(touched).length === 0) return;
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [touched]);

  const cardErrors = useMemo(() => validateCardForm(card), [card]);
  const contactErrors = useMemo(
    () => validateContactFields({ ...contact, city, country }),
    [contact, city, country],
  );
  const serverFieldErrors =
    result && !result.success && result.kind === "validation" ? result.fieldErrors : {};
  const serverCardErrors = result && !result.success && result.kind === "validation" ? result.cardErrors : {};

  function showError(field: string) {
    return submitAttempted || touched[field];
  }

  function contactErrorMessage(field: TextContactField): string | null {
    if (!showError(field)) return null;
    const code = contactErrors[field] ?? serverFieldErrors[field];
    if (!code) return null;
    if (code === "required") return t("validation.required");
    if (field === "customerName") return t("validation.nameTooShort");
    if (field === "customerEmail") return t("validation.invalidEmail");
    if (field === "customerPhone") return t("validation.invalidPhone");
    if (field === "addressLine") return t("validation.invalidAddress");
    return null;
  }

  function cardErrorMessage(field: keyof CardFormInput): string | null {
    if (!showError(field)) return null;
    const code = cardErrors[field] ?? serverCardErrors[field];
    if (!code) return null;
    if (field === "cardholderName") return t("validation.required");
    if (field === "cardNumber") return t("validation.invalidCardNumber");
    if (field === "expiry") return t("validation.invalidExpiry");
    if (field === "cvv") return t("validation.invalidCvv");
    return null;
  }

  const deliveryZone = city ? resolveDeliveryZone(country, city) : null;
  const deliveryFee = deliveryZone ? getDeliveryFeeSar(deliveryZone, deliveryConfig) : 0;
  const cardFeeWaived = deliveryZone ? isCardFeeWaived(deliveryZone) : false;

  const disabled = orderLimitReached || items.length === 0;
  const subtotal = cartSubtotalSar(items);
  const cardNetwork = detectCardNetwork(card.cardNumber);
  const feePercent = cardFeeWaived ? 0 : getCardFeePercent(cardNetwork, feeConfig);
  const feeAmount = calculateCardFeeSar(subtotal, feePercent);
  const total = subtotal + feeAmount + deliveryFee;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitAttempted(true);
    setResult(null);

    const hasContactErrors = Object.keys(contactErrors).length > 0;
    const hasCardErrors = Object.keys(cardErrors).length > 0;
    if (hasContactErrors || hasCardErrors || disabled) return;

    startTransition(async () => {
      const res = await submitOrder({
        ...contact,
        city,
        country,
        currency,
        card,
        items: items.map((i) => ({ refId: i.refId, quantity: i.quantity })),
      });
      setResult(res);
      if (res.success) {
        saveEphemeralOrder(res.receipt);
        clearCart();
        router.push(`/order/${res.reference}`);
      }
    });
  }

  if (!mounted) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-center text-muted">{tCommon("loading")}</div>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="mb-4 text-muted">{t("title")}</p>
        <Link href="/" className="inline-block rounded-md bg-brand px-6 py-2.5 text-sm font-semibold text-white">
          {tCommon("backToHome")}
        </Link>
      </div>
    );
  }

  const cityOptions = citiesForCountry(country);
  const cardIcon = cardNetwork === "VISA" || cardNetwork === "MASTERCARD" ? CARD_ICON[cardNetwork] : null;

  function renderSummary(withButton: boolean) {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="mb-3 text-sm font-semibold">{t("orderSummary")}</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {items.map((item) => (
              <li key={item.refId} className="flex justify-between gap-2">
                <span className="text-muted">
                  {locale === "ar" ? item.nameAr : item.nameEn} × {item.quantity}
                </span>
                <span>
                  <Money amountSar={item.unitPriceSar * item.quantity} rates={rates} />
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3 text-sm">
            <div className="flex justify-between text-muted">
              <span>{t("subtotalLabel")}</span>
              <span>
                <Money amountSar={subtotal} rates={rates} />
              </span>
            </div>
            <div className="flex justify-between text-muted">
              <span>{t("deliveryFeeLabel")}</span>
              <span>
                <Money amountSar={deliveryFee} rates={rates} />
              </span>
            </div>
            {feePercent > 0 && (
              <div className="flex justify-between text-muted">
                <span>{t("cardFeeLabel", { network: cardNetwork, percent: feePercent })}</span>
                <span>
                  <Money amountSar={feeAmount} rates={rates} />
                </span>
              </div>
            )}
            <div className="flex justify-between font-semibold">
              <span>{t("totalLabel")}</span>
              <span>
                <Money amountSar={total} rates={rates} />
              </span>
            </div>
          </div>
        </div>

        {withButton && (
          <>
            <p className="text-xs text-muted">
              {t("termsNotice")}{" "}
              <button type="button" onClick={() => setInfoModal("terms")} className="underline">
                {t("termsLink")}
              </button>{" "}
              {t("and")}{" "}
              <button type="button" onClick={() => setInfoModal("privacy")} className="underline">
                {tPrivacy("title")}
              </button>
              .
            </p>

            <button
              type="submit"
              data-testid="checkout-submit"
              disabled={disabled || pending}
              className="rounded-md bg-brand py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? t("processing") : t("placeOrder")}
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">{t("title")}</h1>

      {orderLimitReached && (
        <p className="mb-6 rounded-md border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-amber-900">
          {t("disabledOrderLimit")}
        </p>
      )}

      {result && !result.success && result.kind === "declined" && (
        <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-danger">{tPayment("declinedTitle")}</p>
          <p className="mt-1 text-sm text-danger">{tPayment("itemsCaused")}</p>
          <ul className="mt-2 list-inside list-disc text-sm text-danger">
            {result.failedItems.map((item) => (
              <li key={item.refId}>
                {locale === "ar" ? item.nameAr : item.nameEn}: {locale === "ar" ? item.messageAr : item.messageEn}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-danger">{tPayment("retryNotice")}</p>
        </div>
      )}

      {result && !result.success && (result.kind === "cart_invalid" || result.kind === "order_limit_reached") && (
        <p className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
          {tCommon("error")}
        </p>
      )}

      {result && !result.success && result.kind === "rate_limited" && (
        <p className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger">
          {t("rateLimited")}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="flex flex-col gap-6 md:col-span-2">
            <fieldset className="rounded-lg border border-border bg-surface p-4">
              <legend className="px-1 text-sm font-semibold">{t("contactInfo")}</legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label={t("fullName")}
                  value={contact.customerName}
                  error={contactErrorMessage("customerName")}
                  onChange={(v) => setContact((c) => ({ ...c, customerName: v }))}
                  onBlur={() => setTouched((t) => ({ ...t, customerName: true }))}
                />
                <Field
                  label={t("email")}
                  type="email"
                  value={contact.customerEmail}
                  error={contactErrorMessage("customerEmail")}
                  onChange={(v) => setContact((c) => ({ ...c, customerEmail: v }))}
                  onBlur={() => setTouched((t) => ({ ...t, customerEmail: true }))}
                />
                <Field
                  label={t("phone")}
                  type="tel"
                  value={contact.customerPhone}
                  error={contactErrorMessage("customerPhone")}
                  onChange={(v) => setContact((c) => ({ ...c, customerPhone: formatPhoneInput(v) }))}
                  onBlur={() => setTouched((t) => ({ ...t, customerPhone: true }))}
                />
              </div>
            </fieldset>

            <fieldset className="rounded-lg border border-border bg-surface p-4">
              <legend className="px-1 text-sm font-semibold">{t("shippingAddress")}</legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field
                    label={t("addressLine")}
                    value={contact.addressLine}
                    error={contactErrorMessage("addressLine")}
                    onChange={(v) => setContact((c) => ({ ...c, addressLine: v }))}
                    onBlur={() => setTouched((t) => ({ ...t, addressLine: true }))}
                  />
                </div>

                <div className="flex flex-col gap-1 text-sm">
                  <span className="font-medium">{t("country")}</span>
                  <Dropdown
                    value={country}
                    onChange={applyCountryChange}
                    ariaLabel={t("country")}
                    className="w-full"
                    buttonClassName="w-full"
                    options={COUNTRIES.map((c) => ({ value: c, label: countryLabel(t, c) }))}
                  />
                </div>

                <div className="flex flex-col gap-1 text-sm">
                  <span className="font-medium">{t("city")}</span>
                  <Dropdown
                    value={city}
                    onChange={setCity}
                    ariaLabel={t("city")}
                    className="w-full"
                    buttonClassName="w-full"
                    options={cityOptions.map((c) => ({ value: c, label: t(cityI18nKey(c)) }))}
                  />
                  {submitAttempted && !city && (
                    <span className="text-xs text-danger">{t("validation.required")}</span>
                  )}
                </div>

                {syncNotice && (
                  <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 sm:col-span-2">
                    {t("currencySyncNote", {
                      currency: currencyLabel(tCommon, syncNotice.currency),
                      country: countryLabel(t, syncNotice.country),
                    })}
                  </p>
                )}
              </div>
            </fieldset>

            <fieldset className="rounded-lg border border-border bg-surface p-4">
              <legend className="px-1 text-sm font-semibold">{t("paymentDetails")}</legend>
              <p className="mb-3 text-xs text-muted">{t("demoNotice")}</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field
                    label={t("cardholderName")}
                    value={card.cardholderName}
                    error={cardErrorMessage("cardholderName")}
                    onChange={(v) => setCard((c) => ({ ...c, cardholderName: v }))}
                    onBlur={() => setTouched((t) => ({ ...t, cardholderName: true }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Field
                    label={t("cardNumber")}
                    inputMode="numeric"
                    value={card.cardNumber}
                    error={cardErrorMessage("cardNumber")}
                    onChange={(v) => setCard((c) => ({ ...c, cardNumber: formatCardNumberInput(v) }))}
                    onBlur={() => setTouched((t) => ({ ...t, cardNumber: true }))}
                    placeholder="4242 4242 4242 4242"
                    maxLength={23}
                    endAdornment={
                      cardIcon ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cardIcon.src} alt={cardIcon.alt} className="h-6 w-9" />
                      ) : null
                    }
                  />
                </div>
                <Field
                  label={t("expiry")}
                  inputMode="numeric"
                  value={card.expiry}
                  error={cardErrorMessage("expiry")}
                  onChange={(v) => setCard((c) => ({ ...c, expiry: formatExpiryInput(v) }))}
                  onBlur={() => setTouched((t) => ({ ...t, expiry: true }))}
                  placeholder="MM/YY"
                  maxLength={5}
                />
                <Field
                  label={t("cvv")}
                  inputMode="numeric"
                  value={card.cvv}
                  error={cardErrorMessage("cvv")}
                  onChange={(v) => setCard((c) => ({ ...c, cvv: formatCvvInput(v) }))}
                  onBlur={() => setTouched((t) => ({ ...t, cvv: true }))}
                  placeholder="123"
                  maxLength={3}
                />
              </div>
            </fieldset>
          </div>

          <div>{renderSummary(false)}</div>
        </div>

        <div className="border-t border-border pt-8">{renderSummary(true)}</div>
      </form>

      <InfoModal
        open={infoModal !== null}
        title={infoModal === "privacy" ? tPrivacy("title") : t("termsLink")}
        src={infoModal ? `/${locale}/${infoModal}` : ""}
        closeLabel={tCommon("close")}
        onClose={() => setInfoModal(null)}
      />
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  onBlur,
  error,
  type = "text",
  inputMode,
  placeholder,
  maxLength,
  endAdornment,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error: string | null;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
  maxLength?: number;
  endAdornment?: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <span className="relative flex items-center">
        <input
          type={type}
          inputMode={inputMode}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          className={`w-full rounded border px-3 py-2 ${endAdornment ? "pe-12" : ""} ${error ? "border-danger" : "border-border"}`}
        />
        {endAdornment && <span className="absolute end-3 flex items-center">{endAdornment}</span>}
      </span>
      {error && <span className="text-xs text-danger">{error}</span>}
    </label>
  );
}
