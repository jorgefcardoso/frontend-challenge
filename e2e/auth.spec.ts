import { expect, test } from "@playwright/test";

test("login autentica usuário demonstrativo e mantém sessão ao navegar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("Kurio123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
  await page.getByRole("link", { name: "Colecionador Kurio" }).click();
  await expect(page.getByRole("heading", { name: "Olá, Colecionador Kurio" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Olá, Colecionador Kurio" })).toBeVisible();
});

test("login rejeita credenciais inválidas", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("naoexiste@kurio.com");
  await page.getByLabel("Senha").fill("senha-incorreta");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("alert")).toHaveText("E-mail ou senha inválidos.");
});

test("cadastro cria conta e autentica automaticamente", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.getByLabel("Nome").fill("Teste Kurio");
  await page.getByLabel("E-mail", { exact: true }).fill("novo@kurio.com");
  await page.getByLabel("Senha").fill("SenhaForte123");
  await page.getByRole("button", { name: "Criar conta" }).last().click();
  await expect(page.getByRole("link", { name: "Teste Kurio" })).toBeVisible();
});

test("logout encerra a sessão", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("Kurio123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
});

test("modal de login mantém o foco, fecha com Escape e devolve o foco ao acionador", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Entrar" }).first();
  await trigger.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Entre na sua conta" });
  const closeButton = dialog.getByRole("button", { name: "Fechar janela" });
  const lastAction = dialog.getByRole("button", { name: "Criar conta" });
  await expect(dialog).toBeVisible();
  await expect(closeButton).toBeFocused();

  await lastAction.focus();
  await page.keyboard.press("Tab");
  await expect(closeButton).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await expect(lastAction).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("dados de cadastro não persistem senha em texto claro", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Criar conta" }).click();
  await page.getByLabel("Nome").fill("Conta Segura");
  await page.getByLabel("E-mail", { exact: true }).fill("segura@kurio.com");
  await page.getByLabel("Senha").fill("SenhaForte123");
  await page.getByRole("button", { name: "Criar conta" }).last().click();
  // Registration derives the PBKDF2 hash asynchronously. Wait for the authenticated
  // UI state before inspecting localStorage so the assertion observes completed work.
  await expect(page.getByRole("link", { name: "Conta Segura" })).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem("kurio-mock-accounts") ?? "");
  expect(stored).not.toContain("SenhaForte123");
  expect(stored).toContain("passwordHash");
  expect(stored).toContain("passwordSalt");
});

test("checkout e endpoints de pedidos exigem autenticação", async ({ page }) => {
  await page.goto("/pagamento");
  await expect(page.getByRole("heading", { name: "Área exclusiva para colecionadores" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Entre na sua conta" })).toBeVisible();
  const statuses = await page.evaluate(async () => {
    const create = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": "unauthenticated-order-1" }, body: JSON.stringify({}) });
    const list = await fetch("/api/orders");
    return [create.status, list.status];
  });
  expect(statuses).toEqual([401, 401]);
});

test("expiração de sessão limpa a conta e impede continuar no fluxo privado", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("Kurio123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("kurio-mock-scenario", "session-expired"));
  await page.goto("/favoritos");
  await expect(page.getByRole("heading", { name: "Área exclusiva para colecionadores" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
});


test("carrinho visitante é mesclado à conta sem perder itens ao autenticar", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("kurio-cart", JSON.stringify([{ slug: "emerald-ape-042", quantity: 2 }]));
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByLabel("E-mail", { exact: true }).fill("demo@kurio.com");
  await page.getByLabel("Senha").fill("Kurio123!");
  await page.getByRole("button", { name: /Entrar/ }).last().click();
  await expect(page.getByRole("link", { name: "Colecionador Kurio" })).toBeVisible();
  await page.getByRole("link", { name: "Carrinho" }).click();
  await expect(page.getByText("Emerald Ape #042")).toBeVisible();
  await expect(page.locator(".cart-quantity")).toContainText("2");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("kurio-cart") ?? "[]") as Array<{slug:string;quantity:number}>);
  expect(stored).toContainEqual({ slug: "emerald-ape-042", quantity: 2 });
});
