import { expect, test } from "vitest";
import { emptyCartStatus } from "../src/fixture";

test("the fixture starts with an empty cart", () => {
  expect(emptyCartStatus).toBe("Cart is empty");
});
