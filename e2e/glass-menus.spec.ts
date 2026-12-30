import { expect, test, type Page } from "@playwright/test";

const designSystems = [
  "Material 2 (MUI default)",
  "Material 3",
  "Liquid Glass",
] as const;
const colorModes = ["Light", "Dark"] as const;
const directions = ["LTR", "RTL"] as const;
const desktop = { width: 1280, height: 850 };
const mobile = { width: 375, height: 812 };
const scenarios = [desktop, mobile].flatMap((viewport) =>
  designSystems.flatMap((designSystem) =>
    colorModes.flatMap((colorMode) =>
      directions.map((direction) => ({
        designSystem,
        colorMode,
        direction,
        viewport,
      })),
    ),
  ),
);

async function choose(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  const listbox = page.getByRole("listbox", { name: label, exact: true });
  await listbox.getByRole("option", { name: value, exact: true }).click();
  await expect(listbox).toBeHidden();
}

for (const { designSystem, colorMode, direction, viewport } of scenarios) {
  const size = viewport === desktop ? "desktop" : "mobile";
  test(`${designSystem} select menus in ${colorMode}, ${direction} on ${size}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize(viewport);
    await page.goto("./workbench/");
    await choose(page, "Design system", designSystem);
    await choose(page, "Color mode", colorMode);
    await choose(page, "Direction", direction);
    await expect(page.getByRole("status")).toContainText(
      colorMode.toLowerCase(),
    );
    await expect(page.locator("[data-prismode-root]")).toHaveCSS(
      "direction",
      direction.toLowerCase(),
    );

    for (const [label, value, options] of [
      ["Design system", designSystem, designSystems],
      ["Color mode", colorMode, [...colorModes, "System"]],
      ["Direction", direction, directions],
    ] as const) {
      await test.step(`${label} anchors its Paper and restores focus`, async () => {
        // MUI hides the page from the accessibility tree while its menu is open.
        const trigger = page.getByRole("combobox", {
          name: label,
          exact: true,
          includeHidden: true,
        });
        await expect(trigger).toHaveText(value);
        await trigger.scrollIntoViewIfNeeded();
        await trigger.press("ArrowDown");
        await expect(trigger).toHaveAttribute("aria-expanded", "true");

        const listbox = page.getByRole("listbox", { name: label, exact: true });
        const paper = page.locator(".MuiMenu-paper.MuiPopover-paper").filter({
          has: listbox,
        });
        await expect(paper).toHaveCSS("position", "absolute");
        await expect(paper).toHaveCSS("direction", direction.toLowerCase());
        if (designSystem === "Liquid Glass") {
          await expect(paper).toHaveCSS("border-radius", "16px");
          const supportsBackdrop = await paper.evaluate(
            () =>
              CSS.supports("backdrop-filter", "blur(1px)") ||
              CSS.supports("-webkit-backdrop-filter", "blur(1px)"),
          );
          if (supportsBackdrop) {
            const alpha = await paper.evaluate((element) => {
              const match = getComputedStyle(element).backgroundColor.match(
                /(?:\/|,)\s*([\d.]+)\s*\)$/,
              );
              if (!match) throw new Error("Expected translucent menu paint");
              return Number(match[1]);
            });
            expect(alpha).toBeCloseTo(colorMode === "Dark" ? 0.68 : 0.58, 2);
            await expect(paper).toHaveCSS("backdrop-filter", /blur\(14px\)/);
            if (page.context().browser()?.browserType().name() === "chromium")
              await expect
                .poll(() =>
                  paper.evaluate(
                    (element) => getComputedStyle(element).backdropFilter,
                  ),
                )
                .toContain("url(");
          }
        }
        // Grow changes the painted bounds until the enter transition ends.
        await expect(paper).toHaveCSS("opacity", "1");
        await expect(paper).toHaveCSS("transform", "none");
        await expect(listbox.getByRole("option")).toHaveText(options);
        await expect(
          listbox.getByRole("option", {
            name: value,
            exact: true,
            selected: true,
          }),
        ).toBeFocused();

        const anchor = await trigger.boundingBox();
        const menu = await paper.boundingBox();
        if (!anchor || !menu)
          throw new Error("Expected visible trigger and Paper");
        const rounding = 2;
        expect(menu.width).toBeGreaterThanOrEqual(anchor.width - rounding);
        expect(menu.width).toBeLessThanOrEqual(anchor.width * 1.5);
        expect(menu.height).toBeGreaterThan(0);
        expect(menu.height).toBeLessThanOrEqual(
          anchor.height * (options.length + 1),
        );
        expect(menu.x).toBeGreaterThanOrEqual(0);
        expect(menu.y).toBeGreaterThanOrEqual(0);
        expect(menu.x + menu.width).toBeLessThanOrEqual(viewport.width);
        expect(menu.y + menu.height).toBeLessThanOrEqual(viewport.height);
        expect(
          Math.abs(menu.x + menu.width / 2 - (anchor.x + anchor.width / 2)),
        ).toBeLessThanOrEqual(rounding);
        expect(
          Math.abs(menu.y - (anchor.y + anchor.height)),
        ).toBeLessThanOrEqual(rounding);

        await page.keyboard.press("Escape");
        await expect(paper).toBeHidden();
        await expect(trigger).toHaveAttribute("aria-expanded", "false");
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveText(value);
      });
    }

    if (designSystem === "Liquid Glass")
      await expect(page.getByTestId("glass")).toHaveCSS(
        "border-radius",
        "22px",
      );
    expect(errors).toEqual([]);
  });
}
