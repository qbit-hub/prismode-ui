import { test, expect, type Locator, type Page } from "@playwright/test";
async function select(page: Page, label: string, option: string) {
  const control = page.getByRole("combobox", { name: label, exact: true });
  await control.click();
  const listbox = page.getByRole("listbox", { name: label, exact: true });
  await listbox.getByRole("option", { name: option, exact: true }).click();
  await expect(control).toHaveText(option);
}

async function expectSeedSwatch(seed: Locator, hex: string) {
  await expect
    .poll(async () => (await seed.inputValue()).toLowerCase())
    .toBe(hex.toLowerCase());
  if (seed.page().context().browser()?.browserType().name() === "webkit")
    return;
  // The native swatch is browser-painted. Wait for the composited center pixel
  // to settle after the preceding menu exit before asserting its exact color.
  await expect
    .poll(async () => {
      const png = await seed.screenshot();
      return seed.page().evaluate(async (base64) => {
        const image = new Image();
        image.src = `data:image/png;base64,${base64}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const context = canvas.getContext("2d");
        if (!context)
          throw new Error("Could not sample the native swatch pixel");
        context.drawImage(
          image,
          -Math.floor(image.width / 2),
          -Math.floor(image.height / 2),
        );
        const rgb = context.getImageData(0, 0, 1, 1).data.slice(0, 3);
        return `#${Array.from(rgb, (channel) => channel.toString(16).padStart(2, "0")).join("")}`;
      }, png.toString("base64"));
    })
    .toBe(hex);
}

test("live themes, computed styles, keyboard dialog, seed, RTL and persistence", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  test.setTimeout(60_000);
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("./workbench/");
  await select(page, "Color mode", "Light");
  const filled = page.getByRole("button", { name: "Count: 0" });
  const tonal = page.getByRole("button", { name: "Open dialog" });
  const elevated = page.getByRole("button", { name: "Elevated", exact: true });
  const background = (el: Element) => getComputedStyle(el).backgroundColor;
  expect(await tonal.evaluate(background)).not.toBe(
    await filled.evaluate(background),
  );
  expect(await elevated.evaluate(background)).not.toBe(
    await filled.evaluate(background),
  );
  await expect(elevated).not.toHaveCSS("box-shadow", "none");
  await expect(filled).toHaveCSS("border-radius", "20px");
  const primary = await filled.evaluate(background);
  const seed = page.getByLabel("Seed color");
  await expect(seed).toHaveAttribute("type", "color");
  await expectSeedSwatch(seed, "#6750a4");
  await seed.fill("#0088ff");
  await expectSeedSwatch(seed, "#0088ff");
  await expect.poll(() => filled.evaluate(background)).not.toBe(primary);
  await page.getByRole("button", { name: "Favorite" }).click();
  await expect(page.getByRole("button", { name: "Favorite" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("switch", { name: "Notifications" }),
  ).toBeChecked();
  await filled.click();
  await page.getByLabel("Your note").fill("Keep my work");
  const surface = page.getByTestId("glass");
  const light = await surface.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await select(page, "Design system", "Liquid Glass");
  await select(page, "Color mode", "Dark");
  await expect(page.getByRole("status")).toContainText("dark");
  await expect(page.getByRole("button", { name: "Count: 1" })).toBeVisible();
  await expect(page.getByLabel("Your note")).toHaveValue("Keep my work");
  expect(
    await surface.evaluate((el) => getComputedStyle(el).backgroundColor),
  ).not.toBe(light);
  const foreground = (el: Element) => getComputedStyle(el).color;
  const oldPrimary = await page
    .getByRole("button", { name: "Count: 1" })
    .evaluate(foreground);
  await seed.fill("#ff0000");
  await expect
    .poll(() =>
      page.getByRole("button", { name: "Count: 1" }).evaluate(foreground),
    )
    .not.toBe(oldPrimary);
  const base = page.getByRole("button", { name: "Count: 1" });
  const outlined = page.getByRole("button", { name: "Outlined" });
  const destructive = page.getByRole("button", { name: "Destructive" });
  const disabled = page.getByRole("button", { name: "Unavailable" });
  await expect(disabled).toBeDisabled();
  expect(
    await disabled.evaluate(
      (el) => getComputedStyle(el, "::before").backdropFilter,
    ),
  ).toBe("none");
  await page.mouse.move(0, 0);
  expect(
    new Set(
      await Promise.all(
        [base, tonal, elevated, outlined, destructive].map((button) =>
          button.evaluate(
            (element) => getComputedStyle(element, "::after").backgroundColor,
          ),
        ),
      ),
    ).size,
  ).toBe(5);
  await select(page, "Direction", "RTL");
  await expect(page.locator("[data-prismode-root]")).toHaveCSS(
    "direction",
    "rtl",
  );
  await expect(page.getByTestId("asymmetric")).toHaveCSS(
    "margin-right",
    "17px",
  );
  await expect(page.getByTestId("asymmetric")).toHaveCSS("margin-left", "0px");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await select(page, "Design system", "Material 3");
  await expect(page.getByRole("button", { name: "Count: 1" })).toBeVisible();
  await expect(page.getByLabel("Your note")).toHaveValue("Keep my work");
  await expect(
    page.getByRole("heading", { name: "One library. Three expressions." }),
  ).toHaveCSS("direction", "ltr");
  await expect(
    page.getByRole("button", { name: "Count: 1" }).locator("bdi"),
  ).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("status")).toHaveText("Resolved mode: dark");
  await expect(page.getByRole("status")).toHaveCSS("direction", "ltr");
  await page.getByRole("button", { name: "Open dialog" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCSS("direction", "rtl");
  await expect(page.getByRole("dialog").locator("bdi").first()).toHaveCSS(
    "direction",
    "ltr",
  );
  await page.screenshot({
    path: "test-results/rtl-dialog.png",
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await select(page, "Design system", "Liquid Glass");
  await page.goto(new URL("/workbench/", page.url()).toString(), {
    waitUntil: "domcontentloaded",
  });
  await expect(
    page.getByRole("combobox", { name: "Color mode", exact: true }),
  ).toHaveText("Dark");
  await expect(
    page.getByRole("combobox", { name: "Design system", exact: true }),
  ).toHaveText("Material 3");
  await expect(
    page.getByRole("combobox", { name: "Direction", exact: true }),
  ).toHaveText("LTR");
  await expect
    .poll(async () => (await seed.inputValue()).toLowerCase())
    .toBe("#6750a4");
  expect(errors).toEqual([]);
});
test("system preference, reduced motion and Liquid Glass fallbacks", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const browserName = page.context().browser()?.browserType().name();
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("./workbench/");
  await select(page, "Color mode", "System");
  await select(page, "Design system", "Liquid Glass");
  await expect(page.getByRole("status")).toContainText("dark");
  const surface = page.getByTestId("glass");
  const appBar = page.locator("[data-prismode-demo] > .MuiAppBar-root");
  await expect(surface).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.getByRole("status")).toContainText("light");
  await select(page, "Color mode", "Dark");
  const trigger = page.getByRole("combobox", {
    name: "Color mode",
    exact: true,
  });
  await trigger.press("ArrowDown");
  const menuPaper = page.locator(".MuiPopover-paper.MuiMenu-paper").filter({
    has: page.getByRole("listbox", { name: "Color mode", exact: true }),
  });
  const surfaces = [surface, menuPaper, appBar];
  const supportsBackdrop = await page.evaluate(() =>
    CSS.supports(
      "(backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))",
    ),
  );
  const supportsReferenceOptics =
    browserName === "chromium" &&
    (await page.evaluate(
      () =>
        CSS.supports("backdrop-filter", "url(#lq-probe)") ||
        CSS.supports("-webkit-backdrop-filter", "url(#lq-probe)"),
    ));
  const solidBackground = "rgb(32, 38, 48)";
  if (supportsBackdrop && supportsReferenceOptics) {
    await expect(surface).toHaveCSS(
      "backdrop-filter",
      /url\(.*-sdf.*blur\(0\.25px\).*saturate\(1\.1\)/,
    );
    await expect(menuPaper).toHaveCSS(
      "backdrop-filter",
      /blur\(14px\).*saturate\(1\.5\)/,
    );
    await expect(appBar).toHaveCSS(
      "backdrop-filter",
      /blur\(1\.5px\).*saturate/,
    );
    await expect(surface).toHaveAttribute("data-prismode-sdf", "true");
    await expect(menuPaper).toHaveAttribute("data-liquid-lens", "true");
    await expect(menuPaper).toHaveCSS("backdrop-filter", /url\(.*lq-lens-/);
    const filterId = await menuPaper.evaluate(
      (el) => el.style.getPropertyValue("--lq-lens").match(/#([^)]*)/)?.[1],
    );
    expect(filterId).toMatch(/^lq-lens-\d+$/);
    const lens = page.locator(`filter[id="${filterId}"]`);
    await expect(lens.locator("feImage")).toHaveAttribute(
      "href",
      /^data:image\/png/,
    );
    const scale = await lens.locator("feDisplacementMap").getAttribute("scale");
    expect(Number(scale)).toBeGreaterThan(0);
    const button = page.getByRole("button", {
      name: "Count: 0",
      includeHidden: true,
    });
    // Liquefy mounts per-element lenses only while their controls are visible.
    await button.scrollIntoViewIfNeeded();
    // MUI's foreground stays sharp while the standalone backdrop bends.
    await expect
      .poll(() =>
        button.evaluate(
          (element) => getComputedStyle(element, "::before").backdropFilter,
        ),
      )
      .toMatch(/url\(.*lq-lens-/);
    await expect(button).toHaveCSS("backdrop-filter", "none");
    const buttonFilterId = await button.evaluate(
      (element) =>
        getComputedStyle(element, "::before").backdropFilter.match(
          /#([\w-]+)/,
        )?.[1],
    );
    expect(buttonFilterId).toMatch(/^lq-lens-\d+$/);
    await expect(
      page.locator(`filter[id="${buttonFilterId}"] feDisplacementMap`),
    ).toHaveAttribute("scale", /^(?=.*[1-9])\d*\.?\d+$/);
  } else if (supportsBackdrop) {
    await expect(surface).toHaveCSS(
      "backdrop-filter",
      "blur(20px) saturate(1.5)",
    );
    await expect(menuPaper).toHaveCSS(
      "backdrop-filter",
      /blur\(14px\).*saturate\(1\.5\)/,
    );
    await expect(appBar).toHaveCSS(
      "backdrop-filter",
      "blur(1.5px) saturate(1.4) brightness(1.05)",
    );
    await expect(surface).not.toHaveAttribute("data-prismode-sdf");
    await expect(menuPaper).not.toHaveAttribute("data-liquid-lens");
    await expect(
      page.locator('filter[id^="lq-lens-"], filter[id$="-sdf"]'),
    ).toHaveCount(0);
    const button = page.getByRole("button", {
      name: "Count: 0",
      includeHidden: true,
    });
    await button.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        button.evaluate(
          (element) => getComputedStyle(element, "::before").backdropFilter,
        ),
      )
      .toBe("saturate(1.12) blur(0.35px)");
  } else {
    for (const element of surfaces)
      await expect(element).toHaveCSS("background-color", solidBackground);
  }

  if (browserName === "chromium") {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
    });
    expect(
      await page.evaluate(
        () => matchMedia("(prefers-reduced-transparency: reduce)").matches,
      ),
    ).toBe(true);
    for (const element of surfaces) {
      await expect(element).toHaveCSS("background-color", solidBackground);
      await expect(element).toHaveCSS("background-image", "none");
      await expect(element).toHaveCSS("backdrop-filter", "none");
    }
  }
  await page.emulateMedia({ forcedColors: "active" });
  const systemColors = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.cssText = "background-color: Canvas; color: CanvasText";
    document.body.append(probe);
    const { backgroundColor, color } = getComputedStyle(probe);
    probe.remove();
    return { backgroundColor, color };
  });
  expect(systemColors.backgroundColor).not.toBe(systemColors.color);
  for (const element of surfaces) {
    await expect(element).toHaveCSS(
      "background-color",
      systemColors.backgroundColor,
    );
    await expect(element).toHaveCSS("color", systemColors.color);
    await expect(element).toHaveCSS("border-top-color", systemColors.color);
    await expect(element).toHaveCSS("border-top-style", "solid");
    await expect(element).toHaveCSS("background-image", "none");
    await expect(element).toHaveCSS("backdrop-filter", "none");
    await expect(element).toHaveCSS("box-shadow", "none");
  }
  await page.keyboard.press("Escape");
  await expect(menuPaper).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(errors).toEqual([]);
});
test("responsive controls stay within the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./workbench/");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await expect(
    page.getByRole("combobox", { name: "Design system", exact: true }),
  ).toBeVisible();
});
