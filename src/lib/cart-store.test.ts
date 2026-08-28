import { beforeEach, describe, expect, it } from "vitest";
import { cartSubtotalSar, cartTotalQuantity, useCartStore, type CartItem } from "./cart-store";
import { MAX_CART_ITEMS } from "./cart-limits";

function makeItem(overrides: Partial<Omit<CartItem, "quantity">> = {}) {
  return {
    refId: "default-prod-01",
    nameAr: "منتج",
    nameEn: "Product",
    image: null,
    unitPriceSar: 100,
    stockQuantity: 20,
    ...overrides,
  };
}

beforeEach(() => {
  // Partial merge, not replace: `replace: true` would also wipe the store's
  // action functions, since Zustand keeps state and actions in one object.
  useCartStore.setState({ items: [], currency: "EGP" });
});

describe("cart store", () => {
  it("adds a new item", () => {
    useCartStore.getState().addItem(makeItem(), 2);
    expect(useCartStore.getState().items).toEqual([{ ...makeItem(), quantity: 2 }]);
  });

  it("combines a repeated add with the existing line", () => {
    useCartStore.getState().addItem(makeItem(), 2);
    useCartStore.getState().addItem(makeItem(), 3);
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].quantity).toBe(5);
  });

  it("caps quantity at the product's known stock", () => {
    useCartStore.getState().addItem(makeItem({ stockQuantity: 3 }), 10);
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });

  it(`never lets total cart quantity exceed ${MAX_CART_ITEMS}`, () => {
    useCartStore.getState().addItem(makeItem({ refId: "a" }), 6);
    useCartStore.getState().addItem(makeItem({ refId: "b" }), 6);
    const total = cartTotalQuantity(useCartStore.getState().items);
    expect(total).toBe(MAX_CART_ITEMS);
  });

  it("rejects an add that has no room left at all", () => {
    useCartStore.getState().addItem(makeItem({ refId: "a" }), MAX_CART_ITEMS);
    useCartStore.getState().addItem(makeItem({ refId: "b" }), 1);
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(cartTotalQuantity(useCartStore.getState().items)).toBe(MAX_CART_ITEMS);
  });

  it("setQuantity updates a line, capped by remaining room across other items", () => {
    useCartStore.getState().addItem(makeItem({ refId: "a" }), 5);
    useCartStore.getState().addItem(makeItem({ refId: "b" }), 2);
    useCartStore.getState().setQuantity("b", 10); // would push total to 15
    const items = useCartStore.getState().items;
    expect(items.find((i) => i.refId === "a")?.quantity).toBe(5);
    expect(items.find((i) => i.refId === "b")?.quantity).toBe(MAX_CART_ITEMS - 5);
  });

  it("setQuantity to 0 removes the line", () => {
    useCartStore.getState().addItem(makeItem(), 2);
    useCartStore.getState().setQuantity("default-prod-01", 0);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("removeItem drops the line entirely", () => {
    useCartStore.getState().addItem(makeItem({ refId: "a" }), 1);
    useCartStore.getState().addItem(makeItem({ refId: "b" }), 1);
    useCartStore.getState().removeItem("a");
    expect(useCartStore.getState().items.map((i) => i.refId)).toEqual(["b"]);
  });

  it("clear empties the cart", () => {
    useCartStore.getState().addItem(makeItem(), 1);
    useCartStore.getState().clear();
    expect(useCartStore.getState().items).toEqual([]);
  });

  it("setCurrency updates the selected currency", () => {
    useCartStore.getState().setCurrency("SAR");
    expect(useCartStore.getState().currency).toBe("SAR");
  });
});

describe("cart totals", () => {
  it("computes subtotal in SAR across lines", () => {
    const items: CartItem[] = [
      { ...makeItem({ refId: "a", unitPriceSar: 50 }), quantity: 2 },
      { ...makeItem({ refId: "b", unitPriceSar: 30 }), quantity: 3 },
    ];
    expect(cartSubtotalSar(items)).toBe(190);
  });

  it("computes total item quantity across lines", () => {
    const items: CartItem[] = [
      { ...makeItem({ refId: "a" }), quantity: 2 },
      { ...makeItem({ refId: "b" }), quantity: 3 },
    ];
    expect(cartTotalQuantity(items)).toBe(5);
  });
});
