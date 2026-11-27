import { expect, test } from "@playwright/test";

const demoCart = [
  { slug: "emerald-ape-042", quantity: 2 },
  { slug: "violet-nomad-314", quantity: 6 },
  { slug: "ivory-baron-088", quantity: 9 },
];

async function loginDemo(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("Kurio123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript((cart) => {
    // Inicializa apenas uma vez por contexto: reloads devem preservar alterações via API.
    if (localStorage.getItem("kurio-cart") === null) {
      localStorage.setItem("kurio-cart", JSON.stringify(cart));
      localStorage.setItem("kurio-cart-count", "17");
    }
  }, demoCart);
  await loginDemo(page);
});

test("pagamento mostra os itens do carrinho e o resumo calculado", async ({ page }) => {
  await page.goto("/pagamento");
  await expect(page.getByRole("heading", { name: "Perfil do colecionador" })).toBeVisible();
  await expect(page.getByText("Emerald Ape #042")).toBeVisible();
  await expect(page.getByText("Violet Nomad #314")).toBeVisible();
  await expect(page.getByText("Ivory Baron #088")).toBeVisible();
  await expect(page.getByText("26.83 ETH")).toBeVisible();
  await expect(page.getByText("26.846 ETH")).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmar compra" })).toBeEnabled();
});

test("formulário de pagamento valida dados e registra uma compra demonstrativa", async ({ page }) => {
  await page.goto("/pagamento");
  await page.locator('input[name="displayName"]').fill("Colecionador Kurio");
  await page.locator('input[name="username"]').fill("colecionador");
  await page.locator('select[name="network"]').selectOption("Ethereum");
  await page.locator('input[name="profileName"]').fill("Minha coleção");
  await page.locator('input[name="walletAddress"]').fill("0x1234567890abcdef");
  await page.locator('select[name="walletType"]').selectOption("Coinbase Wallet");
  await page.locator('input[name="referralCode"]').fill("KURIO2026");
  await page.locator('input[name="email"]').fill("colecionador@example.com");
  await page.locator('select[name="ensName"]').selectOption(".eth");
  await page.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(page.getByRole("heading", { name: "Pedido preparado!" })).toBeVisible();
});

test("carrinho encaminha para pagamento mantendo os itens", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar Emerald Ape #042 ao carrinho" }).click();
  await page.goto("/carrinho");
  await page.getByRole("link", { name: "Conectar e finalizar" }).click();
  await expect(page).toHaveURL(/\/pagamento$/);
  await expect(page.getByText("Emerald Ape #042")).toBeVisible();
});


test("compra confirmada gera recibo e aparece no histórico", async ({ page }) => {
  await page.goto("/pagamento");
  await page.locator('input[name="displayName"]').fill("Colecionador Kurio");
  await page.locator('input[name="username"]').fill("colecionador");
  await page.locator('select[name="network"]').selectOption("Ethereum");
  await page.locator('input[name="profileName"]').fill("Minha coleção");
  await page.locator('input[name="walletAddress"]').fill("0x1234567890abcdef");
  await page.locator('select[name="walletType"]').selectOption("Coinbase Wallet");
  await page.locator('input[name="referralCode"]').fill("KURIO2026");
  await page.locator('input[name="email"]').fill("colecionador@example.com");
  await page.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(page.getByRole("heading", { name: "Pedido preparado!" })).toBeVisible();
  await page.getByRole("button", { name: "Ver recibo" }).click();
  await expect(page).toHaveURL(/\/pedidos\/KUR-/);
  await expect(page.getByRole("heading", { name: "Compra confirmada" })).toBeVisible();
  await page.getByRole("link", { name: "Ver histórico" }).click();
  await expect(page).toHaveURL(/\/pedidos$/);
  await expect(page.getByText(/KUR-\d{4}-/)).toBeVisible();
});

test("pagamento recusado mantém os itens no carrinho e permite nova tentativa", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kurio-mock-scenario", "payment-failed"));
  await page.goto("/pagamento");
  await page.locator('input[name="displayName"]').fill("Colecionador Kurio");
  await page.locator('input[name="username"]').fill("colecionador");
  await page.locator('select[name="network"]').selectOption("Ethereum");
  await page.locator('input[name="profileName"]').fill("Minha coleção");
  await page.locator('input[name="walletAddress"]').fill("0x1234567890abcdef");
  await page.locator('select[name="walletType"]').selectOption("Coinbase Wallet");
  await page.locator('input[name="referralCode"]').fill("KURIO2026");
  await page.locator('input[name="email"]').fill("colecionador@example.com");
  await page.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(page.getByRole("heading", { name: "Pagamento não aprovado" })).toBeVisible();
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("button", { name: "Confirmar compra" })).toBeEnabled();
  await expect(page.getByText("Emerald Ape #042")).toBeVisible();
});

test("pedido pendente pode ser acompanhado e recuperado após confirmação realtime", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kurio-mock-scenario", "payment-pending"));
  await page.goto("/pagamento");
  await page.locator('input[name="displayName"]').fill("Colecionador Kurio");
  await page.locator('input[name="username"]').fill("colecionador");
  await page.locator('select[name="network"]').selectOption("Ethereum");
  await page.locator('input[name="profileName"]').fill("Minha coleção");
  await page.locator('input[name="walletAddress"]').fill("0x1234567890abcdef");
  await page.locator('select[name="walletType"]').selectOption("Coinbase Wallet");
  await page.locator('input[name="referralCode"]').fill("KURIO2026");
  await page.locator('input[name="email"]').fill("colecionador@example.com");
  await page.getByRole("button", { name: "Confirmar compra" }).click();

  await expect(page.getByRole("heading", { name: "Pagamento em processamento" })).toBeVisible();
  await expect(page.getByText("não envie outro pagamento")).toBeVisible();
  await page.getByRole("button", { name: "Acompanhar pedido" }).click();
  await expect(page).toHaveURL(/\/pedidos\/KUR-/);
  await expect(page.getByRole("heading", { name: "Pagamento em processamento" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Atualizar status do pagamento" })).toBeVisible();

  const settlement = await page.evaluate(async () => {
    const orderId = window.location.pathname.split("/").at(-1);
    const response = await fetch(`/__mock/orders/${orderId}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "paid" }),
    });
    return { status: response.status, body: await response.json() };
  });
  expect(settlement.status).toBe(200);
  await expect(page.getByRole("heading", { name: "Compra confirmada" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Compra confirmada" })).toBeVisible();
});

test("pedido pendente pode terminar recusado e mantém o resultado após recarregar", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("kurio-mock-scenario", "payment-pending"));
  await page.goto("/pagamento");
  await page.locator('input[name="displayName"]').fill("Colecionador Kurio");
  await page.locator('input[name="username"]').fill("colecionador");
  await page.locator('select[name="network"]').selectOption("Ethereum");
  await page.locator('input[name="profileName"]').fill("Minha coleção");
  await page.locator('input[name="walletAddress"]').fill("0x1234567890abcdef");
  await page.locator('select[name="walletType"]').selectOption("Coinbase Wallet");
  await page.locator('input[name="referralCode"]').fill("KURIO2026");
  await page.locator('input[name="email"]').fill("colecionador@example.com");
  await page.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(page.getByRole("heading", { name: "Pagamento em processamento" })).toBeVisible();
  await page.getByRole("button", { name: "Acompanhar pedido" }).click();
  await expect(page.getByRole("heading", { name: "Pagamento em processamento" })).toBeVisible();

  const settlement = await page.evaluate(async () => {
    const orderId = window.location.pathname.split("/").at(-1);
    const response = await fetch(`/__mock/orders/${orderId}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "failed", failureReason: "A confirmação expirou." }),
    });
    return { status: response.status, body: await response.json() };
  });
  expect(settlement.status).toBe(200);
  await expect(page.getByRole("heading", { name: "Pagamento não aprovado" })).toBeVisible();
  await expect(page.getByText("A confirmação expirou.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Pagamento não aprovado" })).toBeVisible();
});


test("checkout atualiza preço e total quando recebe nft.updated", async ({ page }) => {
  const cartUpdate = await page.evaluate(async () => {
    const response = await fetch("/api/cart", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [{ slug: "emerald-ape-042", quantity: 1 }] }),
    });
    return response.status;
  });
  expect(cartUpdate).toBe(200);
  // Recria o QueryClient para que o checkout leia o carrinho persistido pela API mock.
  await page.reload();
  await page.goto("/pagamento");
  await expect(page.locator(".payment-item b")).toHaveText("1.19 ETH");
  await expect(page.locator("html")).toHaveAttribute("data-realtime", "connected");

  const update = await page.evaluate(async () => {
    const response = await fetch("/__mock/realtime/nft", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "emerald-ape-042", price: "1.49", version: 1 }),
    });
    return response.status;
  });
  expect(update).toBe(200);
  await expect(page.getByText("Cotação atualizada em tempo real.")).toBeVisible();
  await expect(page.locator(".payment-item b")).toHaveText("1.49 ETH");
  await expect(page.locator(".payment-grand-total strong")).toHaveText("1.506 ETH");
});

test("checkout bloqueia confirmação quando a edição fica indisponível em tempo real", async ({ page }) => {
  const cartUpdate = await page.evaluate(async () => {
    const response = await fetch("/api/cart", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [{ slug: "emerald-ape-042", quantity: 1 }] }),
    });
    return response.status;
  });
  expect(cartUpdate).toBe(200);
  await page.reload();
  await page.goto("/pagamento");
  await expect(page.locator("html")).toHaveAttribute("data-realtime", "connected");
  const update = await page.evaluate(async () => {
    const response = await fetch("/__mock/realtime/nft", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "emerald-ape-042", available: false, version: 1 }),
    });
    return response.status;
  });
  expect(update).toBe(200);
  await expect(page.getByRole("alert").filter({ hasText: "indisponível(is)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmar compra" })).toBeDisabled();
});
