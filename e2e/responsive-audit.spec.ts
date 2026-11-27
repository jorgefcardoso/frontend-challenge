import { expect, test } from "@playwright/test";

const viewports = [
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

const publicRoutes = [
  { path: "/", name: "home" },
  { path: "/nft/emerald-ape-042", name: "detalhe-nft" },
  { path: "/carrinho", name: "carrinho" },
] as const;

const privateRoutes = [
  { path: "/perfil", name: "perfil" },
  { path: "/favoritos", name: "favoritos" },
  { path: "/pedidos", name: "pedidos" },
  { path: "/pagamento", name: "pagamento" },
] as const;

async function signInDemo(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("Kurio123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
}

for (const viewport of viewports) {
  test.describe(`auditoria responsiva ${viewport.name}`, () => {
    for (const route of publicRoutes) {
      test(`${route.name} não cria overflow horizontal`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== "chromium", "Executa uma vez por viewport no Chromium desktop.");
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(route.path);
        await expect(page.locator("main#main-content")).toBeVisible();

        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
        }));

        expect(
          dimensions.document,
          `${route.path} em ${viewport.width}px: scrollWidth do documento excede a viewport (${JSON.stringify(dimensions)})`,
        ).toBeLessThanOrEqual(viewport.width);
        expect(dimensions.body).toBeLessThanOrEqual(viewport.width);
      });
    }

    for (const route of privateRoutes) {
      test(`${route.name} não cria overflow horizontal`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== "chromium", "Executa uma vez por viewport no Chromium desktop.");
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await signInDemo(page);
        await page.goto(route.path);
        await expect(page.locator("main#main-content")).toBeVisible();

        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
        }));

        expect(
          dimensions.document,
          `${route.path} em ${viewport.width}px: scrollWidth do documento excede a viewport (${JSON.stringify(dimensions)})`,
        ).toBeLessThanOrEqual(viewport.width);
        expect(dimensions.body).toBeLessThanOrEqual(viewport.width);
      });
    }
  });
}
