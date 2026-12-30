import { expect, test } from "@playwright/test";

for (const design of ["liquidGlass", "material3", "material2"] as const) {
  for (const mode of ["light", "dark"] as const) {
    test(`Autocomplete keeps focus on its field border in ${design} / ${mode}`, async ({
      page,
    }) => {
      await page.goto("./components/inputs/autocomplete/");
      await page.getByText("Appearance", { exact: true }).click();
      await page.getByLabel("Design").selectOption(design);
      await page.getByLabel("Mode").selectOption(mode);
      await page.getByText("Appearance", { exact: true }).click();

      const input = page.getByRole("combobox", { name: "Accent color" });
      const field = page.locator(
        ".MuiAutocomplete-root .MuiOutlinedInput-root",
      );
      const border = field.locator(".MuiOutlinedInput-notchedOutline");
      await expect(border).toHaveCSS("border-top-width", "1px");
      await input.focus();
      await expect(input).toBeFocused();
      await expect(input).toHaveCSS("outline-style", "none");
      await expect(field).toHaveClass(/Mui-focused/);
      await expect(border).toHaveCSS("border-top-width", "2px");

      await input.fill("Ind");
      await expect(page.getByRole("option", { name: "Indigo" })).toBeVisible();
      await input.press("ArrowDown");
      await input.press("Enter");
      await expect(input).toHaveValue("Indigo");
      await expect(page.getByRole("listbox")).toBeHidden();
    });
  }
}
