import { expect, test } from "@playwright/test";
import { preview } from "vite";

test("the production demo and its assets load under the Pages path", async ({ page }) => {
  const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  try {
    const address = server.httpServer.address();
    if (!address || typeof address === "string") throw new Error("No preview server port");
    const origin = "http://127.0.0.1:" + address.port;

    const response = await page.goto(origin + "/Bug-replay/");
    expect(response?.ok()).toBe(true);
    await expect(page).toHaveURL(origin + "/Bug-replay/");

    const script = await page.locator('script[type="module"]').getAttribute("src");
    expect(script).toMatch(/^\/Bug-replay\/assets\/[^/]+\.js$/);
    const asset = await page.request.get(origin + script);
    expect(asset.ok()).toBe(true);

    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/Bug-replay/favicon.ico");
    const icon = await page.request.get(origin + "/Bug-replay/favicon.ico");
    expect(icon.ok()).toBe(true);
    expect((await icon.body()).subarray(0, 4).toString("hex")).toBe("00000100");

    await page.getByRole("button", { name: "Reset cart and start session" }).click();
    await page.getByRole("button", { name: "Add Notebook" }).click();
    await expect(page.locator("#cart-total")).toHaveText("$10.00");
  } finally {
    await server.close();
  }
});
