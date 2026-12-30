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

async function expectSdfLens(page: Page, element: Locator) {
  if (hasReferenceOptics(page)) {
    await expect(element).toHaveAttribute("data-prismode-sdf", "true");
    await expect(element).toHaveCSS("backdrop-filter", /url\(.*sdf/);
  } else {
    await expect(element).not.toHaveAttribute("data-prismode-sdf");
    await expect(element).toHaveCSS(
      "backdrop-filter",
      "blur(20px) saturate(1.5)",
    );
  }
}

function expectInsideViewport(
  box: { x: number; y: number; width: number; height: number },
  viewport: { width: number; height: number },
) {
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
}

for (const { mode, direction, viewport } of scenarios) {
  test(`Liquid Glass Dialog, Modal and AppBar in ${mode}, ${direction} at ${viewport.width}px`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize(viewport);
    await page.goto("./workbench/");
    await choose(page, "Design system", "Liquid Glass");
    await choose(page, "Color mode", mode);
    await choose(page, "Direction", direction);
    await page.getByRole("link", { name: "Browse Core components" }).click();

    const gallery = page.getByRole("region", {
      name: "Material UI Core gallery",
    });

    // AppBar: its optical recipe must not replace MUI positioning or stacking.
    const appBarDemo = gallery.getByRole("article", {
      name: "App Bar",
      exact: true,
    });
    await appBarDemo.scrollIntoViewIfNeeded();
    const appBar = appBarDemo.locator(".MuiAppBar-root");
    await expect(appBar).toBeVisible();
    await expect(appBar).toHaveCSS("position", "sticky");
    await expect(appBar).toHaveCSS("z-index", "1100");
    await expect(appBar).toHaveCSS("border-radius", "20px");
    await expect(appBar).toHaveCSS("backdrop-filter", /blur\(1.5px\)/);
    await expectLiquidLens(
      page,
      appBar,
      "blur(1.5px) saturate(1.4) brightness(1.05)",
    );
    const decoration = await appBar.evaluate((element) => {
      const css = getComputedStyle(element, "::after");
      return {
        content: css.content,
        position: css.position,
        height: css.height,
        pointerEvents: css.pointerEvents,
      };
    });
    expect(decoration).toMatchObject({
      content: '""',
      position: "absolute",
      height: "12px",
      pointerEvents: "none",
    });
    const appBarBox = await appBar.boundingBox();
    if (!appBarBox) throw new Error("Expected visible AppBar");
    const appBarContainer = await appBarDemo.boundingBox();
    if (!appBarContainer) throw new Error("Expected AppBar demo container");
    expect(appBarBox.x).toBeGreaterThanOrEqual(appBarContainer.x);
    expect(appBarBox.x + appBarBox.width).toBeLessThanOrEqual(
      appBarContainer.x + appBarContainer.width + 1,
    );

    // The toolbar stays pinned while its own route list scrolls.
    const scrollRegion = appBarDemo.getByTestId("trail-scroll");
    const appBarY = appBarBox.y;
    await scrollRegion.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await expect
      .poll(async () => (await appBar.boundingBox())?.y)
      .toBeCloseTo(appBarY, 0);

    // Its Popover-backed menu must layer above the AppBar and restore focus.
    const menuTrigger = appBarDemo.getByRole("button", {
      name: "Trail options",
    });
    await menuTrigger.click();
    const menu = page.getByRole("menu", { name: "Trail options" });
    await expect(menu).toBeVisible();
    const menuPaper = page.locator(".MuiMenu-paper").last();
    await expect(menuPaper).toHaveCSS("position", "absolute");
    const menuLayer = page.locator(".MuiPopover-root").last();
    await expect(menuLayer).toHaveCSS("position", "fixed");
    await expect(menuLayer).toHaveCSS("z-index", "1300");
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(menuTrigger).toBeFocused();

    // Dialog: MUI owns the fixed Modal root, Paper geometry, focus and scrim.
    const dialogTrigger = gallery
      .getByRole("article", { name: "Dialog", exact: true })
      .getByRole("button", { name: "Review draft" });
    await dialogTrigger.scrollIntoViewIfNeeded();
    await dialogTrigger.click();
    const dialog = page.getByRole("dialog", { name: "Review draft" });
    const dialogRoot = page.locator(".MuiDialog-root").last();
    const dialogBackdrop = dialogRoot.locator(".MuiBackdrop-root");
    await expect(dialog).toBeVisible();
    await expect(dialogRoot).toHaveCSS("position", "fixed");
    await expect(dialogRoot).toHaveCSS("z-index", "1300");
    await expect(dialog).toHaveCSS("position", "relative");
    await expect(dialog).toHaveCSS("border-radius", "22px");
    await expect(dialog).toHaveCSS("backdrop-filter", /blur\(20px\)/);
    await expectLiquidLens(
      page,
      dialog,
      "blur(20px) saturate(1.7) brightness(1.06)",
    );
    const dialogPaint = await dialog.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(alphaOf(dialogPaint)).toBeCloseTo(mode === "Dark" ? 0.58 : 0.54, 2);
    await expect(dialogBackdrop).toHaveCSS("z-index", "-1");
    await expect(dialogBackdrop).toHaveCSS("backdrop-filter", "none");
    const dialogScrim = await dialogBackdrop.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(alphaOf(dialogScrim)).toBeCloseTo(mode === "Dark" ? 0.45 : 0.26, 2);
    const dialogBox = await dialog.boundingBox();
    if (!dialogBox) throw new Error("Expected visible Dialog Paper");
    expectInsideViewport(dialogBox, viewport);
    await page.keyboard.press("Tab");
    await expect(
      dialog.getByRole("button", { name: "Close review" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(dialogTrigger).toBeFocused();

    // Modal stays behavioral: the explicitly composed GlassSurface is painted.
    const modalTrigger = gallery
      .getByRole("article", { name: "Modal", exact: true })
      .getByRole("button", { name: "Open sample modal" });
    await modalTrigger.scrollIntoViewIfNeeded();
    await modalTrigger.click();
    const modal = page.getByRole("dialog", {
      name: "Custom modal contents",
    });
    const modalRoot = page.locator(".MuiModal-root").last();
    const modalBackdrop = modalRoot.locator(".MuiBackdrop-root");
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute("aria-modal", "true");
    await expect(modal).toHaveAttribute("data-prismode-glass", "enhanced");
    await expectSdfLens(page, modal);
    await expect(modal).toHaveCSS("position", "relative");
    await expect(modal).toHaveCSS("border-radius", "22px");
    await expect(modalRoot).toHaveCSS("position", "fixed");
    await expect(modalRoot).toHaveCSS("z-index", "1300");
    await expect(modalBackdrop).toHaveCSS("z-index", "-1");
    await expect(modalBackdrop).toHaveCSS("backdrop-filter", "none");
    const modalScrim = await modalBackdrop.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(alphaOf(modalScrim)).toBeCloseTo(mode === "Dark" ? 0.45 : 0.26, 2);
    const modalBox = await modal.boundingBox();
    if (!modalBox) throw new Error("Expected visible Modal GlassSurface");
    expectInsideViewport(modalBox, viewport);
    await page.keyboard.press("Tab");
    await expect(
      modal.getByRole("button", { name: "Open nested dialog" }),
    ).toBeFocused();

    // A nested Dialog must become the top modal without losing the parent
    // Modal's focus scope; Escape closes only the topmost layer.
    const nestedTrigger = modal.getByRole("button", {
      name: "Open nested dialog",
    });
    await nestedTrigger.click();
    const nestedDialog = page.getByRole("dialog", { name: "Nested review" });
    const nestedDialogRoot = page.locator(".MuiDialog-root").last();
    const parentModalRoot = page.locator(
      ".MuiModal-root:has([data-prismode-glass='enhanced'])",
    );
    await expect(nestedDialog).toBeVisible();
    await expect(page.locator(".MuiModal-root")).toHaveCount(2);
    await expect(parentModalRoot).toHaveAttribute("aria-hidden", "true");
    await expect(nestedDialogRoot).toHaveCSS("position", "fixed");
    await expect(nestedDialogRoot).toHaveCSS("z-index", "1300");
    await expect(nestedDialog).toHaveCSS("backdrop-filter", /blur[(]20px[)]/);
    const nestedBackdrop = nestedDialogRoot.locator(".MuiBackdrop-root");
    await expect(nestedBackdrop).toHaveCSS("backdrop-filter", "none");
    await page.keyboard.press("Tab");
    await expect(
      nestedDialog.getByRole("button", { name: "Close nested dialog" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(nestedDialog).toBeHidden();
    await expect(nestedTrigger).toBeFocused();
    await expect(modal).toBeVisible();
    await expect(parentModalRoot).not.toHaveAttribute("aria-hidden", "true");
    await expect(page.locator(".MuiModal-root")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();
    await expect(modalTrigger).toBeFocused();

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width);
    expect(errors).toEqual([]);
  });
}

test("Liquid Glass Dialog and Modal preserve their focus lifecycle with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./workbench/");
  await choose(page, "Design system", "Liquid Glass");
  await choose(page, "Color mode", "Dark");
  await page.getByRole("link", { name: "Browse Core components" }).click();

  const gallery = page.getByRole("region", {
    name: "Material UI Core gallery",
  });
  const dialogTrigger = gallery
    .getByRole("article", { name: "Dialog", exact: true })
    .getByRole("button", { name: "Review draft" });
  await dialogTrigger.scrollIntoViewIfNeeded();
  await dialogTrigger.click();
  const dialog = page.getByRole("dialog", { name: "Review draft" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("transition-duration", "0s");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(dialogTrigger).toBeFocused();

  const modalTrigger = gallery
    .getByRole("article", { name: "Modal", exact: true })
    .getByRole("button", { name: "Open sample modal" });
  await modalTrigger.scrollIntoViewIfNeeded();
  await modalTrigger.click();
  const modal = page.getByRole("dialog", {
    name: "Custom modal contents",
  });
  await expect(modal).toBeVisible();
  await expect(modal).toHaveCSS("animation-name", "none");
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(modalTrigger).toBeFocused();
});
