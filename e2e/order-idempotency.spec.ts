import { expect, test } from "@playwright/test";

const orderInput = {
  items: [{ slug: "emerald-ape-042", quantity: 1, unitPrice: "1.19" }],
  subtotal: "1.19",
  discount: "0",
  networkFee: "0.016",
  total: "1.206",
  wallet: "MetaMask",
  profile: { displayName: "Teste", email: "teste@example.com" },
};

test("criação de pedido é idempotente e conflito de payload retorna 409", async ({ page }) => {
  await page.goto("/");
  await page.locator("#root > *").first().waitFor();

  const result = await page.evaluate(async (input) => {
    const login = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "demo@kurio.com", password: "Kurio123!" }) });
    if (!login.ok) throw new Error("Não foi possível autenticar o usuário de teste.");
    const headers = { "Content-Type": "application/json", "Idempotency-Key": "e2e-order-key-0001" };
    const first = await fetch("/api/orders", { method: "POST", headers, body: JSON.stringify(input) });
    const firstBody = await first.json();
    const replay = await fetch("/api/orders", { method: "POST", headers, body: JSON.stringify(input) });
    const replayBody = await replay.json();
    const conflict = await fetch("/api/orders", {
      method: "POST",
      headers,
      body: JSON.stringify({ ...input, profile: { displayName: "Outro", email: "outro@example.com" } }),
    });
    return {
      firstStatus: first.status,
      replayStatus: replay.status,
      sameId: firstBody.id === replayBody.id,
      conflictStatus: conflict.status,
    };
  }, orderInput);

  expect(result.firstStatus).toBe(201);
  expect(result.replayStatus).toBe(200);
  expect(result.sameId).toBe(true);
  expect(result.conflictStatus).toBe(409);
});

test("timeout após persistência recupera o mesmo pedido pela chave", async ({ page }) => {
  await page.goto("/");
  await page.locator("#root > *").first().waitFor();

  const result = await page.evaluate(async (input) => {
    const login = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "demo@kurio.com", password: "Kurio123!" }) });
    if (!login.ok) throw new Error("Não foi possível autenticar o usuário de teste.");
    localStorage.setItem("kurio-mock-scenario", "timeout-after-order");
    const headers = { "Content-Type": "application/json", "Idempotency-Key": "e2e-timeout-key-0001" };
    const first = await fetch("/api/orders", { method: "POST", headers, body: JSON.stringify(input) });
    const retry = await fetch("/api/orders", { method: "POST", headers, body: JSON.stringify(input) });
    const retryBody = await retry.json();
    const ordersResponse = await fetch("/api/orders");
    const ordersBody = await ordersResponse.json() as { orders?: Array<{ id: string }> };
    const persistedOrder = ordersBody.orders?.find((order) => order.id === retryBody.id);
    return {
      firstStatus: first.status,
      retryStatus: retry.status,
      sameId: typeof retryBody.id === "string" && persistedOrder?.id === retryBody.id,
      persistedOnce: ordersBody.orders?.filter((order) => order.id === retryBody.id).length === 1,
    };
  }, orderInput);

  expect(result.firstStatus).toBe(504);
  expect(result.retryStatus).toBe(200);
  expect(result.sameId).toBe(true);
  expect(result.persistedOnce).toBe(true);
});
