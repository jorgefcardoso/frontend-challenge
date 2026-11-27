import { expect, test } from "@playwright/test";

async function emitNftUpdate(page: import("@playwright/test").Page, version: number, price: string) {
  const response = await page.evaluate(async ({ version, price }) => {
    const result = await fetch("/__mock/realtime/nft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: "emerald-ape-042",
        version,
        price,
        available: true,
      }),
    });
    return { status: result.status, body: await result.json() };
  }, { version, price });
  expect(response.status).toBe(200);
}

test("Socket.IO entrega nft.updated emitido pelo servidor MSW e ignora evento duplicado ou antigo", async ({ page }) => {
  await page.goto("/");
  await page.locator("#root > *").first().waitFor();

  await expect.poll(() => page.evaluate(() => ({
    status: document.documentElement.dataset.realtime ?? "",
    error: document.documentElement.dataset.realtimeError ?? "",
  })), {
    timeout: 10_000,
    message: "Socket.IO não conectou. Consulte o atributo data-realtime-error no DOM para identificar o motivo.",
  }).toMatchObject({ status: "connected" });

  await emitNftUpdate(page, 2, "1.27");

  await expect.poll(() => page.evaluate(() => ({
    version: document.documentElement.dataset.realtimeLastNftVersion ?? "",
    price: document.documentElement.dataset.realtimeLastNftPrice ?? "",
  })), { timeout: 8_000 }).toEqual({ version: "2", price: "1.27" });

  await expect.poll(async () => page.evaluate(async () => {
    const response = await fetch("/api/nfts/emerald-ape-042");
    const nft = await response.json();
    return nft.price;
  }), { timeout: 8_000 }).toBe("1.27");

  // Duplicate and stale versions are rejected by the mock server.
  const duplicate = await page.evaluate(async () => {
    const response = await fetch("/__mock/realtime/nft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "emerald-ape-042", version: 2, price: "9.99" }),
    });
    return response.status;
  });
  const stale = await page.evaluate(async () => {
    const response = await fetch("/__mock/realtime/nft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "emerald-ape-042", version: 1, price: "8.88" }),
    });
    return response.status;
  });
  expect(duplicate).toBe(409);
  expect(stale).toBe(409);

  await expect.poll(async () => page.evaluate(async () => {
    const response = await fetch("/api/nfts/emerald-ape-042");
    const nft = await response.json();
    return nft.price;
  }), { timeout: 8_000 }).toBe("1.27");
});


test("Socket.IO entrega order.updated publicado pelo handler MSW", async ({ page }) => {
  await page.goto("/");
  await page.locator("#root > *").first().waitFor();

  await expect.poll(() => page.evaluate(() => ({
    status: document.documentElement.dataset.realtime ?? "",
    error: document.documentElement.dataset.realtimeError ?? "",
  })), {
    timeout: 10_000,
    message: "Socket.IO não conectou. Consulte o atributo data-realtime-error no DOM para identificar o motivo.",
  }).toMatchObject({ status: "connected" });

  const response = await page.evaluate(async () => {
    const result = await fetch("/__mock/realtime/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: "ord-realtime-e2e",
        version: 1,
        status: "paid",
      }),
    });
    return { status: result.status, body: await result.json() };
  });
  expect(response.status).toBe(200);

  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.realtimeLastOrderVersion ?? ""), {
    timeout: 8_000,
  }).toBe("1");
});
