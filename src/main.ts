import { emptyCartStatus, formatAmount, parseQuantity, products } from "./fixture";

const productList = document.querySelector("#products")!;
const cartLines = document.querySelector("#cart-lines")!;
const lineTemplate = document.querySelector<HTMLTemplateElement>("#cart-line")!;
const cartCount = document.querySelector("#cart-count")!;
const cartTotal = document.querySelector("#cart-total")!;
const cartEmpty = document.querySelector("#cart-empty")!;
const checkout = document.querySelector("#checkout")!;
const checkoutStatus = document.querySelector("#checkout-status")!;

const lines = products.map((product) => {
  const productRow = document.createElement("li");
  const addButton = document.createElement("button");
  addButton.id = "add-" + product.id;
  addButton.type = "button";
  addButton.textContent = "Add " + product.name;
  productRow.append(formatAmount(product.priceInCents) + " ", addButton);
  productList.append(productRow);

  const row = lineTemplate.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
  const input = row.querySelector("input")!;
  const amount = row.querySelector("output")!;
  const removeButton = row.querySelector("button")!;
  input.id = "quantity-" + product.id;
  row.querySelector("label")!.prepend(product.name + " ");
  amount.id = "amount-" + product.id;
  removeButton.id = "remove-" + product.id;
  removeButton.textContent = "Remove " + product.name;
  cartLines.append(row);

  const line = { product, quantity: 0, row, input, amount, addButton };

  function setQuantity(quantity: number) {
    line.quantity = quantity;
    checkoutStatus.textContent = "";
    renderCart();
  }

  addButton.addEventListener("click", () => setQuantity(line.quantity + 1));
  input.addEventListener("change", () => {
    const quantity = parseQuantity(input.value);
    if (quantity === undefined) {
      input.value = String(line.quantity);
      return;
    }
    setQuantity(quantity);
  });
  removeButton.addEventListener("click", () => setQuantity(0));
  return line;
});

function renderCart() {
  let items = 0;
  let total = 0;
  for (const { product, quantity, row, input, amount, addButton } of lines) {
    const lineAmount = product.priceInCents * quantity;
    items += quantity;
    total += lineAmount;
    row.hidden = quantity === 0;
    if (input.value !== String(quantity)) input.value = String(quantity);
    amount.textContent = formatAmount(lineAmount);
    addButton.disabled = quantity === 99;
  }
  cartCount.textContent = String(items);
  cartTotal.textContent = formatAmount(total);
  cartEmpty.textContent = items === 0 ? emptyCartStatus : "";
}

checkout.addEventListener("click", () => {
  checkoutStatus.textContent = lines.some((line) => line.quantity > 0)
    ? "Cart is ready for checkout"
    : emptyCartStatus;
});

renderCart();
