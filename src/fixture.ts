export const products = [
  { id: "notebook", name: "Notebook", priceInCents: 1000 },
  { id: "pen", name: "Pen", priceInCents: 250 },
] as const;

export const emptyCartStatus = "Cart is empty";

export function parseQuantity(value: string): number | undefined {
  return /^[1-9][0-9]?$/.test(value) ? Number(value) : undefined;
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatAmount(cents: number): string {
  return dollars.format(cents / 100);
}

export const fixtureId = "empty-cart-v1";
export const bugCaseIds = ["B01", "B02", "B03", "B04", "B05", "B06", "B07", "B08", "B09", "B10"] as const;
export const checkoutTarget = "checkout";
export const cartCountTarget = "cart-count";
export const cartTotalTarget = "cart-total";
export const checkoutStatusTarget = "checkout-status";
export const readyCheckoutStatus = "Cart is ready for checkout";
export const emptyCheckoutError = { code: "empty-cart-checkout", message: "Cannot check out an empty cart" } as const;

export const cartProducts = products.map((product) => ({
  ...product,
  addTarget: `add-${product.id}` as const,
  removeTarget: `remove-${product.id}` as const,
  quantityTarget: `quantity-${product.id}` as const,
  amountTarget: `amount-${product.id}` as const,
}));
