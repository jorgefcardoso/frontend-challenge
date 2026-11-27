import { expect, test } from "@playwright/test";

test("MSW entrega contratos REST com preço ETH em string decimal", async ({ page }) => {
  await page.goto("/");
  // A aplicação só monta o React depois que o worker do MSW termina de iniciar.
  // Esperar o primeiro elemento evita disparar fetch antes da interceptação estar pronta.
  await page.locator("#root > *").first().waitFor();
  const response = await page.evaluate(async () => {
    const result = await fetch("/api/nfts");
    return { status: result.status, body: await result.json() };
  });
  expect(response.status).toBe(200);
  expect(response.body.items.length).toBeGreaterThan(0);
  expect(typeof response.body.items[0].price).toBe("string");
  expect(response.body.items[0].price).toMatch(/^\d+\.\d+$/);
});

test("detalhe inexistente retorna 404 tipado", async ({ page }) => {
  await page.goto("/");
  // A aplicação só monta o React depois que o worker do MSW termina de iniciar.
  // Esperar o primeiro elemento evita disparar fetch antes da interceptação estar pronta.
  await page.locator("#root > *").first().waitFor();
  const response = await page.evaluate(async () => {
    const result = await fetch("/api/nfts/slug-inexistente");
    return { status: result.status, body: await result.json() };
  });
  expect(response.status).toBe(404);
  expect(response.body.code).toBe("NOT_FOUND");
});

test("MSW valida carrinho e cupom na camada HTTP", async ({ page }) => {
  await page.goto("/carrinho");
  await page.locator("#root > *").first().waitFor();
  const result = await page.evaluate(async () => {
    const invalidCart = await fetch("/api/cart", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [{ slug: "emerald-ape-042", quantity: 0 }] }),
    });
    const validCoupon = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "KURIO10", subtotalEth: "10.00" }),
    });
    const coupon = await validCoupon.json();
    return { invalidStatus: invalidCart.status, couponStatus: validCoupon.status, coupon };
  });
  expect(result.invalidStatus).toBe(422);
  expect(result.couponStatus).toBe(200);
  expect(result.coupon.discountPercent).toBe(10);
  expect(result.coupon.discountEth).toBe("1");
});
