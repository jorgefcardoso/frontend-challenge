import { expect, test } from "@playwright/test";

test("catálogo aplica busca e mantém o estado na URL", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Buscar NFTs, coleções ou criadores...").fill("Emerald");
  await expect(page).toHaveURL(/q=Emerald/);
  await expect(page.getByRole("heading", { name: "Emerald Ape #042" })).toBeVisible();
  await expect(page.locator(".nft-card")).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Emerald Ape #042" })).toBeVisible();
  await expect(page.locator(".nft-card")).toHaveCount(1);
});

test("filtro de coleção e faixa de preço consultam o endpoint paginado", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => document.documentElement.dataset.kurioReady === "true");
  const response = await page.evaluate(async () => {
    const result = await fetch("/api/nfts?category=Arte%20digital&minPrice=1.00&maxPrice=1.50&page=1&pageSize=9&sort=price-low");
    return { status: result.status, body: await result.json() };
  });
  expect(response.status).toBe(200);
  expect(response.body.items.length).toBeGreaterThan(0);
  expect(response.body.items.every((item: { category: string; price: string }) => item.category === "Arte digital" && Number(item.price) >= 1 && Number(item.price) <= 1.5)).toBeTruthy();
  expect(response.body.page).toBe(1);
  expect(response.body.pageSize).toBe(9);
});

test("rede e ordenação são refletidas nos parâmetros da URL", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Ordenar por:").selectOption("price-low");
  await expect(page).toHaveURL(/sort=price-low/);
  await page.getByLabel("Buscar NFTs, coleções ou criadores...").fill("Sage");
  await expect(page).toHaveURL(/q=Sage/);
  await expect(page.locator(".nft-card")).toHaveCount(1);
});

test("endpoint pagina resultados com metadados consistentes", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => document.documentElement.dataset.kurioReady === "true");
  const result = await page.evaluate(async () => {
    const response = await fetch("/api/nfts?page=2&pageSize=3&sort=price-low");
    return await response.json();
  });
  expect(result.page).toBe(2);
  expect(result.pageSize).toBe(3);
  expect(result.total).toBe(9);
  expect(result.items).toHaveLength(3);
  expect(Number(result.items[0].price)).toBeLessThanOrEqual(Number(result.items[1].price));
});
