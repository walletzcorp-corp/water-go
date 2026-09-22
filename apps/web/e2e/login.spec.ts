import { expect, test } from "@playwright/test";

test.describe("Tela de login", () => {
  test("exibe o formulário de login com validação de campos", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("WaterGo")).toBeVisible();

    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page.getByText("E-mail inválido")).toBeVisible();
    await expect(page.getByText(/Senha deve ter ao menos/)).toBeVisible();
  });

  test("permite navegar para a tela de cadastro de cliente", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Criar conta de cliente" }).click();
    await expect(page).toHaveURL(/registrar/);
    await expect(page.getByText("Crie sua conta de cliente")).toBeVisible();
  });

  test("login com credenciais de desenvolvimento redireciona para o painel do cliente", async ({ page }) => {
    test.skip(!process.env.API_AVAILABLE, "Requer API + MongoDB rodando (docker compose up -d)");

    await page.goto("/login");
    await page.getByLabel("E-mail").fill("cliente@watergo.dev");
    await page.getByLabel("Senha").fill("Cliente@123");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page).toHaveURL(/cliente/);
    await expect(page.getByText("Meu painel")).toBeVisible();
  });
});
