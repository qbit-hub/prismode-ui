import { expect, test, type Locator, type Page } from "@playwright/test";

const scenarios = [
  { mode: "Light", direction: "LTR", viewport: { width: 1280, height: 900 } },
  { mode: "Light", direction: "RTL", viewport: { width: 1280, height: 900 } },
  { mode: "Dark", direction: "LTR", viewport: { width: 1280, height: 900 } },
  { mode: "Dark", direction: "RTL", viewport: { width: 1280, height: 900 } },
  { mode: "Light", direction: "LTR", viewport: { width: 390, height: 844 } },
  { mode: "Light", direction: "RTL", viewport: { width: 390, height: 844 } },
  { mode: "Dark", direction: "LTR", viewport: { width: 390, height: 844 } },
  { mode: "Dark", direction: "RTL", viewport: { width: 390, height: 844 } },
] as const;

async function choose(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page
    .getByRole("listbox", { name: label, exact: true })
    .getByRole("option", { name: value, exact: true })
    .click();
}

function alphaOf(paint: string) {
  const match = /(?:\/|,)\s*([\d.]+)\s*\)$/.exec(paint);
  if (!match) throw new Error(`Expected translucent paint, received: ${paint}`);
  return Number(match[1]);
}

function hasReferenceOptics(page: Page) {
  return page.context().browser()?.browserType().name() === "chromium";
}

async function expectLiquidLens(
  page: Page,
  element: Locator,
  fallback: string,
) {
  if (hasReferenceOptics(page)) {
    await expect(element).toHaveAttribute("data-liquid-lens", "true");
    await expect(element).toHaveCSS("backdrop-filter", /url\(.*lq-lens-/);
  } else {
    await expect(element).not.toHaveAttribute("data-liquid-lens");
    await expect(element).toHaveCSS("backdrop-filter", fallback);
  }
}

for (const { mode, direction, viewport } of scenarios) {
  test(`Liquid Glass Autocomplete, Tooltip and Drawer in ${mode}, ${direction} at ${viewport.width}px`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize(viewport);
    await page.goto("./workbench/");
    await choose(page, "Design system", "Liquid Glass");
    await choose(page, "Color mode", mode);
    await choose(page, "Direction", direction);
    await page.getByRole("link", { name: "Browse Core components" }).click();

    const gallery = page.getByRole("region", {
      name: "Material UI Core gallery",
    });

    // Autocomplete: MUI Popper owns positioning; Paper owns glass paint only.
    const autocomplete = gallery
      .getByRole("article", { name: "Autocomplete", exact: true })
      .getByRole("combobox", { name: "Accent color" });
    await autocomplete.scrollIntoViewIfNeeded();
    await autocomplete.fill("Ind");
    const listbox = page.getByRole("listbox").filter({ hasText: "Indigo" });
    const autoPaper = page.locator(".MuiAutocomplete-paper").filter({
      has: listbox,
    });
    const autoPopper = page.locator(".MuiAutocomplete-popper").filter({
      has: listbox,
    });
    await expect(autoPaper).toBeVisible();
    await expect(autoPaper).toHaveCSS("border-radius", "16px");
    await expect(autoPaper).toHaveCSS("backdrop-filter", /blur\(14px\)/);
    await expectLiquidLens(
      page,
      autoPaper,
      "blur(14px) saturate(1.5) brightness(1.04)",
    );
    const autoPaint = await autoPaper.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    const autoAlpha = alphaOf(autoPaint);
    expect(autoAlpha).toBeCloseTo(mode === "Dark" ? 0.68 : 0.58, 2);
    await expect(autoPopper).toHaveCSS("position", "absolute");
    const autocompleteRoot = gallery
      .getByRole("article", { name: "Autocomplete", exact: true })
      .locator(".MuiAutocomplete-root");
    const anchorBox = await autocompleteRoot.boundingBox();
    const popperBox = await autoPopper.boundingBox();
    if (!anchorBox || !popperBox)
      throw new Error("Expected visible Autocomplete anchor and Popper");
    expect(popperBox.width).toBeGreaterThanOrEqual(anchorBox.width - 4);
    expect(popperBox.width).toBeLessThanOrEqual(anchorBox.width * 1.5);
    expect(Math.abs(popperBox.x - anchorBox.x)).toBeLessThanOrEqual(2);
    expect(popperBox.x).toBeGreaterThanOrEqual(0);
    expect(popperBox.y).toBeGreaterThanOrEqual(0);
    expect(popperBox.x + popperBox.width).toBeLessThanOrEqual(
      viewport.width + 2,
    );
    await autocomplete.press("ArrowDown");
    await autocomplete.press("Enter");
    await expect(autocomplete).toHaveValue("Indigo");
    await expect(listbox).toBeHidden();

    // Tooltip: the arrow must use the same fill as the rounded glass body.
    const tooltipTrigger = gallery
      .getByRole("article", { name: "Tooltip", exact: true })
      .getByRole("button", { name: "Preview help" });
    await tooltipTrigger.scrollIntoViewIfNeeded();
    await tooltipTrigger.hover();
    const tooltipPopper = page
      .locator(".MuiTooltip-popper")
      .filter({ hasText: "Preview changes before publishing." });
    const tooltip = tooltipPopper.locator(".MuiTooltip-tooltip");
    await expect(tooltipPopper).toBeVisible();
    await expect(tooltip).toHaveCSS("border-radius", "10px");
    await expect(tooltip).toHaveCSS("backdrop-filter", /blur\(10px\)/);
    await expectLiquidLens(page, tooltip, "blur(10px) saturate(1.4)");
    const tooltipPaint = await tooltip.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    const tooltipAlpha = alphaOf(tooltipPaint);
    expect(tooltipAlpha).toBeCloseTo(mode === "Dark" ? 0.68 : 0.62, 2);
    const arrowFill = await tooltip
      .locator(".MuiTooltip-arrow")
      .evaluate(
        (element) => getComputedStyle(element, "::before").backgroundColor,
      );
    const tooltipFill = await tooltip.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(arrowFill).toBe(tooltipFill);
    await expect(tooltipPopper).toHaveCSS("position", "absolute");
    const tooltipBox = await tooltipPopper.boundingBox();
    if (!tooltipBox) throw new Error("Expected visible Tooltip Popper");
    expect(tooltipBox.x).toBeGreaterThanOrEqual(0);
    expect(tooltipBox.y).toBeGreaterThanOrEqual(0);
    expect(tooltipBox.x + tooltipBox.width).toBeLessThanOrEqual(
      viewport.width + 2,
    );
    await tooltipTrigger.focus();
    await page.keyboard.press("Escape");
    await expect(tooltipPopper).toBeHidden();

    // Drawer: blur is bounded to its Paper. The full-screen Backdrop is a
    // translucent scrim, avoiding an expensive viewport-sized filter.
    const drawerTrigger = gallery
      .getByRole("article", { name: "Drawer", exact: true })
      .getByRole("button", { name: "Open sample drawer" });
    await drawerTrigger.scrollIntoViewIfNeeded();
    await drawerTrigger.click();
    const drawer = page.locator(".MuiDrawer-paper").last();
    const backdrop = page.locator(".MuiBackdrop-root").last();
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveCSS("position", "fixed");
    await expect(drawer).toHaveCSS("border-radius", "20px");
    await expect(drawer).toHaveCSS("backdrop-filter", /blur\(20px\)/);
    await expectLiquidLens(
      page,
      drawer,
      "blur(20px) saturate(1.7) brightness(1.06)",
    );
    const drawerPaint = await drawer.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(alphaOf(drawerPaint)).toBeCloseTo(mode === "Dark" ? 0.58 : 0.54, 2);
    await expect(drawer).toHaveCSS("transform", "none");
    await expect(backdrop).toHaveCSS("opacity", "1");
    await expect(backdrop).toHaveCSS("backdrop-filter", "none");
    const scrimPaint = await backdrop.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    const scrimAlpha = alphaOf(scrimPaint);
    expect(scrimAlpha).toBeCloseTo(mode === "Dark" ? 0.45 : 0.26, 2);
    const drawerBox = await drawer.boundingBox();
    if (!drawerBox) throw new Error("Expected visible Drawer Paper");
    expect(drawerBox.width).toBeLessThanOrEqual(viewport.width);
    expect(drawerBox.x).toBeGreaterThanOrEqual(0);
    expect(drawerBox.x + drawerBox.width).toBeLessThanOrEqual(
      viewport.width + 1,
    );
    if (direction === "LTR")
      expect(drawerBox.x + drawerBox.width).toBeCloseTo(viewport.width, 0);
    else expect(drawerBox.x).toBeCloseTo(0, 0);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(drawerTrigger).toBeFocused();
  });
}

test("Liquid Glass Drawer respects reduced motion without losing its focus lifecycle", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./workbench/");
  await choose(page, "Design system", "Liquid Glass");
  await choose(page, "Color mode", "Dark");
  await page.getByRole("link", { name: "Browse Core components" }).click();
  const trigger = page
    .getByRole("article", { name: "Drawer", exact: true })
    .getByRole("button", { name: "Open sample drawer" });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  const drawer = page.locator(".MuiDrawer-paper").last();
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveCSS("transition-duration", "0s");
  await expect(drawer).toHaveCSS("transform", "none");
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
});
