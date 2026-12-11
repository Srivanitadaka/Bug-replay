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
