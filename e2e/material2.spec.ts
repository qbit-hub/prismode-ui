import { expect, test } from "@playwright/test";

test("Material 2 uses MUI defaults and preserves demo state when switching", async ({
  page,
}) => {
  await page.goto("./components/inputs/button/");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page.getByText("Appearance", { exact: true }).click();
  await page.getByLabel("Design").selectOption("material2");
  await page.getByLabel("Mode").selectOption("light");
  await expect(page.getByLabel("Seed")).toBeDisabled();
  const saved = page.getByRole("button", { name: "Saved", exact: true });
  await expect(saved).toHaveCSS("background-color", "rgb(25, 118, 210)");
  await expect(saved).toHaveCSS("border-radius", "4px");
  await expect(saved).toHaveCSS("text-transform", "uppercase");
  await expect(saved).not.toHaveAttribute("data-liquid-lens");
  await expect(
    page.getByRole("button", { name: "Save copy", exact: true }),
  ).toHaveCount(0);
  await page.getByLabel("Mode").selectOption("dark");
  await expect(saved).toHaveCSS("background-color", "rgb(144, 202, 249)");
  await page.getByLabel("Design").selectOption("material3");
  await expect(page.getByLabel("Seed")).toBeEnabled();
  await expect(saved).toHaveCSS("border-radius", "20px");
  await page.getByLabel("Design").selectOption("liquidGlass");
  await expect(saved).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save copy", exact: true }),
  ).toBeVisible();
});
