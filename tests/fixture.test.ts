import { expect, test } from "vitest";
import { emptyCartStatus, formatAmount, parseQuantity } from "../src/fixture";

test("the fixture starts with an empty cart", () => {
  expect(emptyCartStatus).toBe("Cart is empty");
});

test("quantity edits accept only whole numbers from 1 through 99", () => {
  expect(parseQuantity("1")).toBe(1);
  expect(parseQuantity("99")).toBe(99);
  for (const invalid of ["", "0", "100", "-1", "2.5", "2e1", " 2 "]) {
    expect(parseQuantity(invalid)).toBeUndefined();
  }
});

test("cart amounts display as USD with two decimal places", () => {
  expect(formatAmount(0)).toBe("$0.00");
  expect(formatAmount(1750)).toBe("$17.50");
});
