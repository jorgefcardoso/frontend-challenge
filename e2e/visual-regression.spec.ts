import { expect, test, type Page } from "@playwright/test";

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

async function signInDemo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("Kurio123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
}

async function enableVisualRegressionMode(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("kurio-visual-regression", "1");
  });
}

async function prepareScreenshot(page: Page) {
  await expect(page.locator("main#main-content")).toBeVisible();
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        caret-color: transparent !important;
        scroll-behavior: auto !important;
      }
    `,
  });
  await page.evaluate(async () => {
    // A captura é fullPage: carregue também as imagens que ficam fora da viewport.
    // Sem isso, loading="lazy" pode deixar imagens ausentes no screenshot.
    for (const image of Array.from(document.images)) {
      image.loading = "eager";
    }

    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images, image => image.decode().catch(() => undefined)),
    );
  });
}

for (const viewport of viewports) {
  test.describe(`regressão visual ${viewport.name}`, () => {
    for (const route of publicRoutes) {
      test(`${route.name} corresponde à referência visual`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== "chromium", "As referências visuais são geradas uma vez no Chromium.");
        await enableVisualRegressionMode(page);
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await page.goto(route.path);
        await prepareScreenshot(page);

        await expect(page).toHaveScreenshot(`${route.name}-${viewport.name}.png`, {
          fullPage: true,
          animations: "disabled",
          caret: "hide",
          scale: "css",
          maxDiffPixelRatio: 0.01,
        });
      });
    }

    for (const route of privateRoutes) {
      test(`${route.name} corresponde à referência visual`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== "chromium", "As referências visuais são geradas uma vez no Chromium.");
        await enableVisualRegressionMode(page);
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await signInDemo(page);
        await page.goto(route.path);
        await prepareScreenshot(page);

        await expect(page).toHaveScreenshot(`${route.name}-${viewport.name}.png`, {
          fullPage: true,
          animations: "disabled",
          caret: "hide",
          scale: "css",
          maxDiffPixelRatio: 0.01,
        });
      });
    }
  });
}
