import { expect, test } from "@playwright/test";

const routes = [
  // O destaque da home alterna automaticamente; qualquer um dos três títulos é válido.
  { path: "/", heading: /seja dono do futuro|encontre sua próxima|colecione o que é/i },
  { path: "/nft/emerald-ape-042", heading: "Emerald Ape #042" },
  { path: "/carrinho", heading: "Resumo da carteira" },
  { path: "/pagamento", heading: "Perfil do colecionador" },
] as const;

for (const route of routes) {
  test(`acessibilidade básica: nomes de controles e estrutura em ${route.path}`, async ({ page }) => {
    // Pagamento é uma rota privada desde a etapa de autenticação.
    // Autentica apenas neste cenário para auditar o formulário real, não o bloqueio de acesso.
    if (route.path === "/pagamento") {
      await page.goto("/");
      await page.getByRole("button", { name: "Entrar" }).click();
      await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
      await page.getByLabel("Senha").fill("Kurio123!");
      await page.getByRole("button", { name: /Entrar/ }).last().click();
      await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
    }

    await page.goto(route.path);
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("heading", { name: route.heading })).toBeVisible();

    const unnamedButtons = await page.locator("button:visible").evaluateAll(buttons => buttons
      .filter(button => {
        const element = button as HTMLButtonElement;
        const labelledBy = element.getAttribute("aria-labelledby");
        const labelledByText = labelledBy
          ? labelledBy.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? "").join(" ").trim()
          : "";
        return !(
          element.getAttribute("aria-label")?.trim() || labelledByText ||
          element.getAttribute("title")?.trim() || element.innerText.trim() ||
          element.querySelector("img[alt]")?.getAttribute("alt")?.trim()
        );
      })
      .map(button => button.outerHTML.slice(0, 180)));
    expect(unnamedButtons, `Botões sem nome acessível: ${unnamedButtons.join(" | ")}`).toEqual([]);

    const unlabeledFields = await page.locator("input:visible, select:visible, textarea:visible").evaluateAll(fields => fields
      .filter(field => {
        const element = field as HTMLInputElement;
        const labelledBy = element.getAttribute("aria-labelledby");
        const labelledByText = labelledBy
          ? labelledBy.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? "").join(" ").trim()
          : "";
        return !(
          element.labels?.length || element.getAttribute("aria-label")?.trim() ||
          labelledByText || element.getAttribute("title")?.trim()
        );
      })
      .map(field => field.outerHTML.slice(0, 180)));
    expect(unlabeledFields, `Campos sem rótulo: ${unlabeledFields.join(" | ")}`).toEqual([]);

    await expect(page.locator("main#main-content")).toHaveCount(1);
  });
}

test("link para pular ao conteúdo funciona por teclado", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => document.documentElement.dataset.kurioReady === "true");

  const skipLink = page.getByRole("link", {
    name: "Pular para o conteúdo",
  });

  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});
