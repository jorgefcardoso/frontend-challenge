import { expect, test } from "@playwright/test";

async function loginDemo(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("Kurio123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
}

test("favoritos persistem e podem ser removidos", async ({ page }) => {
  await loginDemo(page);
  await page.getByRole("button", { name: "Adicionar aos favoritos" }).first().click();
  await page.getByRole("link", { name: "Favoritos" }).first().click();
  await expect(page.getByRole("heading", { name: "Meus favoritos" })).toBeVisible();
  await expect(page.getByText("Emerald Ape #042")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Emerald Ape #042")).toBeVisible();
  await page.getByRole("button", { name: "Remover", exact: false }).first().click();
  await expect(page.getByText("Sua lista está vazia")).toBeVisible();
});

test("perfil permite editar nome e mantém e-mail somente leitura", async ({ page }) => {
  await loginDemo(page);
  await page.getByRole("link", { name: "Colecionador Kurio" }).click();
  await page.getByLabel("Nome de exibição").fill("Colecionador Atualizado");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("heading", { name: "Olá, Colecionador Atualizado" })).toBeVisible();
  const persistedName = await page.evaluate(() => {
    const accounts = JSON.parse(localStorage.getItem("kurio-mock-accounts") ?? "[]") as Array<{ id: string; name: string }>;
    return accounts.find(account => account.id === "user-demo-1")?.name;
  });
  expect(persistedName).toBe("Colecionador Atualizado");
  await expect(page.getByLabel("E-mail")).toHaveValue("demo@kurio.com");
  await expect(page.getByLabel("E-mail")).toHaveAttribute("readonly", "");
});

test("carteiras podem ser adicionadas, definidas como principal e removidas", async ({ page }) => {
  await loginDemo(page);
  await page.getByRole("link", { name: "Colecionador Kurio" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Carteira Polygon");
  await page.getByLabel("Rede").selectOption("Polygon");
  await page.getByLabel("Endereço").fill("0x1234567890ABCDEF");
  await page.getByRole("button", { name: "Adicionar carteira" }).click();
  await expect(page.getByText("Carteira Polygon")).toBeVisible();
  await page.getByRole("button", { name: "Definir principal" }).click();
  await expect(page.getByText("Polygon · Principal")).toBeVisible();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Remover Carteira Polygon" }).click();
  await expect(page.getByText("Carteira Polygon")).toHaveCount(0);
});

test("favoritos e carteiras são isolados entre contas", async ({ page }) => {
  await loginDemo(page);
  await page.getByRole("button", { name: "Adicionar aos favoritos" }).first().click();
  await page.getByRole("link", { name: "Colecionador Kurio" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Carteira Privada");
  await page.getByLabel("Rede").selectOption("Polygon");
  await page.getByLabel("Endereço").fill("0xAAAAAAAA12345678");
  await page.getByRole("button", { name: "Adicionar carteira" }).click();
  await expect(page.getByText("Carteira Privada")).toBeVisible();
  await page.getByRole("button", { name: "Sair" }).click();
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.getByLabel("Nome").fill("Outra Conta");
  await page.getByLabel("E-mail", { exact: true }).fill("outra-conta@kurio.com");
  await page.getByLabel("Senha").fill("SenhaForte123");
  await page.getByRole("button", { name: "Criar conta" }).last().click();
  await expect(page.getByText("Carteira Privada")).toHaveCount(0);
  await page.getByRole("link", { name: "Favoritos" }).click();
  await expect(page.getByText("Sua lista está vazia")).toBeVisible();
});


test("perfil permite alterar a foto de perfil e mantém após recarregar", async ({ page }) => {
  await loginDemo(page);
  await page.getByRole("link", { name: "Colecionador Kurio" }).click();
  await page.getByLabel("Foto de perfil").setInputFiles({
    name: "avatar.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p7sAAAAASUVORK5CYII=", "base64"),
  });
  const profileUpdate = page.waitForResponse(response =>
    response.url().endsWith("/api/account/profile") && response.request().method() === "PATCH",
  );
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  const profileResponse = await profileUpdate;
  expect(profileResponse.ok()).toBeTruthy();
  await expect(page.getByRole("status")).toHaveText("Perfil atualizado com sucesso.");
  await expect(page.getByRole("img", { name: "Foto de perfil de Colecionador Kurio" })).toBeVisible();
  const persistedAvatar = await page.evaluate(() => {
    const accounts = JSON.parse(localStorage.getItem("kurio-mock-accounts") ?? "[]") as Array<{ id: string; avatarUrl?: string }>;
    return accounts.find(account => account.id === "user-demo-1")?.avatarUrl;
  });
  expect(persistedAvatar).toMatch(/^data:image\/png;base64,/);
  expect(await page.evaluate(() => localStorage.getItem("kurio-mock-profile:user-demo-1"))).toBeNull();
  await page.reload();
  await expect(page.getByRole("img", { name: "Foto de perfil de Colecionador Kurio" })).toBeVisible();
});

test("senha pode ser alterada e a nova credencial funciona no próximo login", async ({ page }) => {
  await loginDemo(page);
  await page.getByRole("link", { name: "Colecionador Kurio" }).click();
  await page.getByLabel("Senha atual").fill("Kurio123!");
  await page.getByLabel("Nova senha", { exact: true }).fill("KurioNova123!");
  await page.getByLabel("Confirmar nova senha").fill("KurioNova123!");
  await page.getByRole("button", { name: "Alterar senha" }).click();
  await expect(page.getByRole("status")).toHaveText("Senha alterada. Use a nova senha no próximo login.");
  await page.getByRole("button", { name: "Sair" }).click();
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("KurioNova123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
});

test("carteira pode ser editada e a alteração persiste após recarregar", async ({ page }) => {
  await loginDemo(page);
  await page.getByRole("link", { name: "Colecionador Kurio" }).click();
  await page.getByRole("button", { name: "Editar" }).first().click();
  await page.getByLabel("Nome da carteira editada").fill("MetaMask Atualizada");
  await page.getByLabel("Rede da carteira editada").selectOption("Polygon");
  await page.getByLabel("Endereço da carteira editada").fill("0x9876543210ABCDEF");
  await page.getByRole("button", { name: "Salvar carteira" }).click();
  await expect(page.getByText("MetaMask Atualizada")).toBeVisible();
  await expect(page.getByText("Polygon · Principal")).toBeVisible();
  await page.reload();
  await expect(page.getByText("MetaMask Atualizada")).toBeVisible();
});
