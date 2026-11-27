import { expect, test } from "@playwright/test";

const nftRoutes = [
  ["emerald-ape-042", "Emerald Ape #042"],
  ["sage-nomad-001", "Sage Nomad #001"],
  ["neon-vessel-552", "Neon Vessel #552"],
  ["cosmic-bloom-018", "Cosmic Bloom #018"],
  ["violet-seed-214", "Violet Seed #214"],
  ["every-dawn-083", "Every Dawn #083"],
  ["golden-hour-207", "Golden Hour #207"],
  ["golden-signal-160", "Golden Signal #160"],
  ["golden-drift-310", "Golden Drift #310"],
] as const;

test("home abre com o destaque principal", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /seja dono do futuro/i })).toBeVisible();
});

for (const [slug, title] of nftRoutes) {
  test(`detalhes independentes: ${title}`, async ({ page }) => {
    await page.goto(`/nft/${slug}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sobre este NFT:" })).toBeVisible();
    await expect(page.getByRole("button", { name: "COMPRAR" })).toBeVisible();
  });
}

test("clicar em um card abre sua página individual", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /ver detalhes de Emerald Ape #042/i }).click();
  await expect(page).toHaveURL(/\/nft\/emerald-ape-042$/);
  await expect(page.getByRole("heading", { name: "Emerald Ape #042" })).toBeVisible();
});
