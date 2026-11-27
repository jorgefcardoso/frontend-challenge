import { expect, test } from "@playwright/test";

test("carrinho começa vazio e permite adicionar NFTs do catálogo", async ({ page }) => {
  await page.goto("/carrinho");
  await expect(page.getByRole("heading", { name: "Resumo da carteira" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Seu carrinho está vazio" })).toBeVisible();
  await expect(page.locator(".cart-grand-total strong")).toHaveText("0.000 ETH");
  await page.getByRole("link", { name: "Explorar NFTs" }).click();
  await page.getByRole("button", { name: "Adicionar Emerald Ape #042 ao carrinho" }).click();
  await page.getByRole("link", { name: /Abrir carrinho/ }).click();
  await expect(page.getByText("Emerald Ape #042")).toBeVisible();
  await expect(page.locator(".cart-row .cart-line-total")).toHaveText("1.19 ETH");
});

test("quantidade e cupom atualizam o resumo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Adicionar Emerald Ape #042 ao carrinho" }).click();
  await page.getByRole("link", { name: /Abrir carrinho/ }).click();
  await page.getByRole("button", { name: "Aumentar Emerald Ape #042" }).click();
  await expect(page.locator(".cart-row .cart-line-total")).toHaveText("2.38 ETH");
  await page.getByLabel("Código promocional").fill("KURIO10");
  await page.getByRole("button", { name: "Aplicar" }).click();
  await expect(page.getByRole("status")).toContainText("10% de desconto");
});
