import { expect, test } from "@playwright/test";

for (const mode of ["light", "dark"] as const) {
  for (const direction of ["ltr", "rtl"] as const) {
    for (const width of [1280, 390]) {
      test(`Liquid Glass Autocomplete paint in ${mode}/${direction}/${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("./components/inputs/autocomplete/");
        await page.getByText("Appearance", { exact: true }).click();
        await page.getByLabel("Design").selectOption("liquidGlass");
        await page.getByLabel("Mode").selectOption(mode);
        await page.getByLabel("Direction").selectOption(direction);
        await page.getByText("Appearance", { exact: true }).click();
        const root = page.locator(".MuiAutocomplete-root");
        const field = root.locator(".MuiOutlinedInput-root");
        const input = page.getByRole("combobox", { name: "Accent color" });
        const label = root.locator(".MuiInputLabel-root");
        const legend = field.locator("legend");
        const border = field.locator("fieldset");
        await expect(field).not.toHaveCSS("box-shadow", /inset/);
        // The label's transform transitions when direction changes. Verify
        // the settled notch rather than a transient animation frame.
        await expect
          .poll(async () => {
            const labelBox = (await label.boundingBox())!;
            const notchBox = (await legend.boundingBox())!;
            return Math.min(
              labelBox.x - notchBox.x,
              notchBox.x + notchBox.width - labelBox.x - labelBox.width,
            );
          })
          .toBeGreaterThan(0);
        await input.click();
        await expect(field).not.toHaveCSS("box-shadow", /inset/);
        await expect(border).toHaveCSS("border-top-width", "2px");
        await expect(input).toHaveCSS("outline-style", "none");
        const clear = root.locator(".MuiAutocomplete-clearIndicator");
        const popup = root.locator(".MuiAutocomplete-popupIndicator");
        for (const indicator of [clear, popup]) {
          await expect(indicator).toBeVisible();
          await expect(indicator).toHaveCSS("backdrop-filter", "none");
          await expect(indicator).toHaveCSS("box-shadow", "none");
          await expect(indicator).not.toHaveAttribute("data-liquid-lens");
        }
        const a = (await clear.boundingBox())!;
        const b = (await popup.boundingBox())!;
        const gap = Math.max(a.x, b.x) - Math.min(a.x + a.width, b.x + b.width);
        expect(gap).toBeGreaterThanOrEqual(3);
        const listbox = page.getByRole("listbox");
        const selected = listbox.getByRole("option", { name: "Jade" });
        const hovered = listbox.getByRole("option", { name: "Indigo" });
        const disabled = listbox.getByRole("option", { name: "Slate" });
        await hovered.hover();
        await expect(selected).toHaveAttribute("aria-selected", "true");
        await expect(selected).toHaveCSS("box-shadow", /inset/);
        await expect(hovered).toHaveCSS("box-shadow", "none");
        const [selectedPaint, hoveredPaint] = await Promise.all(
          [selected, hovered].map((option) =>
            option.evaluate((el) => getComputedStyle(el).backgroundColor),
          ),
        );
        expect(selectedPaint).not.toBe(hoveredPaint);
        const selectedBox = (await selected.boundingBox())!;
        const hoveredBox = (await hovered.boundingBox())!;
        expect(
          selectedBox.y - hoveredBox.y - hoveredBox.height,
        ).toBeGreaterThanOrEqual(1);
        await expect(disabled).toHaveAttribute("aria-disabled", "true");
        await input.fill("Ind");
        await input.press("ArrowDown");
        await expect(hovered).toHaveClass(/Mui-focusVisible/);
        await expect(hovered).toHaveCSS("outline-style", "solid");
        await input.press("Enter");
        await expect(input).toHaveValue("Indigo");
        await expect(listbox).toBeHidden();
        await input.click();
        await clear.click();
        await expect(input).toHaveValue("");
      });
    }
  }
}
