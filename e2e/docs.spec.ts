import { expect, test, type Locator } from "@playwright/test";

async function contrastOn(target: Locator, backdrop: string) {
  return target.evaluate((element, backdrop) => {
    const css = getComputedStyle(element);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d")!;
    const numbers = (value: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, alpha / 255];
    };
    const color = numbers(css.color);
    const bg = numbers(css.backgroundColor);
    const under = numbers(backdrop);
    const alpha = bg[3] ?? 1;
    const luminance = (rgb: number[]) =>
      rgb
        .slice(0, 3)
        .map((value) => value / 255)
        .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
        .reduce(
          (sum, n, index) => sum + n * [0.2126, 0.7152, 0.0722][index],
          0,
        );
    const painted = bg
      .slice(0, 3)
      .map((value, i) => value * alpha + under[i] * (1 - alpha));
    const [lo, hi] = [luminance(color), luminance(painted)].sort(
      (a, b) => a - b,
    );
    return (hi + 0.05) / (lo + 0.05);
  }, backdrop);
}

test("portable docs smoke covers the toolbar, menu, dialog, focus and readable fallback", async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("./");
  await expect(
    page.getByRole("heading", { name: "Prismode UI" }),
  ).toBeVisible();
  const docs = page.locator(".docs");
  await expect(docs).toHaveCSS("background-color", "rgb(16, 21, 30)");
  expect(
    await contrastOn(
      page.getByRole("link", { name: "Get started" }),
      await docs.evaluate((node) => getComputedStyle(node).backgroundColor),
    ),
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    await page.locator('[data-liquid-lens="true"]').count(),
  ).toBeLessThanOrEqual(12);
  const scroller = page.getByTestId("trail-scroll");
  const bar = page.getByTestId("trail-toolbar");
  await expect(bar).toHaveCSS("position", "sticky");
  await scroller.evaluate((node) => {
    node.scrollTop = 90;
  });
  await expect
    .poll(() => scroller.evaluate((node) => node.scrollTop))
    .toBeGreaterThan(30);
  const trigger = bar.getByRole("button", { name: "Trail options" });
  await trigger.press("Enter");
  const menu = page.getByRole("menu", { name: "Trail options" });
  await expect(
    menu.getByRole("menuitem", { name: "Featured order" }),
  ).toBeFocused();
  const paper = page.locator(".MuiMenu-paper");
  if (browserName !== "chromium") {
    const backdrop = await paper.evaluate(
      (node) => getComputedStyle(node).backdropFilter,
    );
    expect(backdrop).not.toContain("url(");
  }
  expect(await contrastOn(paper, "rgb(250, 232, 218)")).toBeGreaterThanOrEqual(
    4.5,
  );
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.goto("./components/feedback/dialog/");
  const launch = page.getByRole("button", { name: "Review draft" });
  await launch.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Review draft" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Close review" }),
  ).toBeFocused();
  expect(await contrastOn(dialog, "rgb(117, 134, 155)")).toBeGreaterThanOrEqual(
    4.5,
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(launch).toBeFocused();
  expect(errors).toEqual([]);
});

test("Appearance Direction stays usable over the Trail planner toolbar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1707, height: 767 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page.getByTestId("trail-toolbar")).toBeVisible();
  await page.getByText("Appearance", { exact: true }).click();

  const direction = page.getByRole("combobox", { name: "Direction" });
  await expect(direction).toHaveValue("ltr");
  await expect
    .poll(() =>
      direction.evaluate((select) => {
        const { x, y, width, height } = select.getBoundingClientRect();
        const hits = document.elementsFromPoint(x + width / 2, y + height / 2);
        return hits[0] === select;
      }),
    )
    .toBe(true);
  await direction.click({ trial: true });
  await direction.focus();
  await direction.selectOption("rtl");
  await expect(direction).toHaveValue("rtl");
  await expect(direction).toBeFocused();
});

test("live optics are capped and removed when their functional layers leave", async ({
  page,
}) => {
  await page.goto("./");
  const toolbar = page.getByTestId("trail-toolbar");
  if (page.context().browser()?.browserType().name() !== "chromium") {
    await expect(toolbar).toHaveCSS(
      "backdrop-filter",
      "blur(1.5px) saturate(1.4) brightness(1.05)",
    );
    await expect(page.locator('filter[id^="lq-lens-"]')).toHaveCount(0);
    await page.goto("./components/");
    await expect(page.locator('filter[id^="lq-lens-"]')).toHaveCount(0);
    return;
  }
  await expect(toolbar).toHaveAttribute("data-liquid-lens", "true");
  const baseline = await page.locator('filter[id^="lq-lens-"]').count();
  expect(baseline).toBeGreaterThan(0);
  expect(baseline).toBeLessThanOrEqual(12);
  await toolbar.evaluate((element) => {
    const fixture = document.createElement("div");
    fixture.id = "optics-cap-fixture";
    fixture.setAttribute("aria-hidden", "true");
    for (let index = 0; index < 18; index++) {
      const clone = element.cloneNode(false) as HTMLElement;
      clone.removeAttribute("data-testid");
      clone.removeAttribute("data-liquid-lens");
      clone.style.cssText =
        "position:fixed;inset:auto;top:4px;left:4px;width:110px;height:40px;pointer-events:none";
      fixture.append(clone);
    }
    document.body.append(fixture);
  });
  await expect(page.locator('[data-liquid-lens="true"]')).toHaveCount(12);
  await expect(page.locator('filter[id^="lq-lens-"]')).toHaveCount(12);
  await page.locator("#optics-cap-fixture").evaluate((node) => node.remove());
  await expect(page.locator('filter[id^="lq-lens-"]')).toHaveCount(baseline);
  await page.goto("./components/");
  await expect(page.locator('filter[id^="lq-lens-"]')).toHaveCount(0);
});

const views = [
  ["inputs/switch", "Switch"],
  ["data-display/table", "Table"],
  ["feedback/dialog", "Dialog"],
  ["surfaces/app-bar", "App Bar"],
  ["navigation/tabs", "Tabs"],
  ["layout/image-list", "Image List"],
  ["utilities/popover", "Popover"],
] as const;

for (const mode of ["light", "dark"] as const) {
  test(`captures all seven docs categories and functional layers in ${mode}`, async ({
    page,
  }, info) => {
    test.setTimeout(60_000);
    await page.setViewportSize(
      mode === "dark"
        ? { width: 375, height: 812 }
        : { width: 1280, height: 850 },
    );
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.goto("./");
    const scroller = page.getByTestId("trail-scroll");
    const bar = page.getByTestId("trail-toolbar");
    await expect(bar).toHaveCSS("position", "sticky");
    await expect
      .poll(() =>
        bar.evaluate((node) => getComputedStyle(node, "::after").content),
      )
      .not.toBe("none");
    const top = (await bar.boundingBox())!.y;
    await scroller.evaluate((node) => {
      node.scrollTop = 92;
    });
    await expect
      .poll(() => scroller.evaluate((node) => node.scrollTop))
      .toBeGreaterThan(30);
    expect(Math.abs((await bar.boundingBox())!.y - top)).toBeLessThanOrEqual(2);
    if (page.context().browser()?.browserType().name() === "chromium") {
      // The provider assigns its optic owner after hydration; wait for the
      // per-element lens before comparing the live and blur-only captures.
      await expect
        .poll(
          () => bar.evaluate((node) => getComputedStyle(node).backdropFilter),
          { timeout: 5000 },
        )
        .toContain("url(");
      const backdrop = await bar.evaluate(
        (node) => getComputedStyle(node).backdropFilter,
      );
      expect(backdrop).toContain("url(");
      expect(backdrop).toContain("lq-lens-");
      const id = await bar.evaluate(
        (node) =>
          node.style.getPropertyValue("--lq-lens").match(/#([\w-]+)/)?.[1],
      );
      const displacement = page.locator(`filter[id="${id}"] feDisplacementMap`);
      const scale = await displacement.getAttribute("scale");
      expect(Number(scale)).toBeGreaterThan(0);
      const barBox = await bar.boundingBox();
      if (!barBox) throw new Error("Expected visible sticky AppBar");
      // Element-only screenshots omit backdrop pixels for sticky descendants.
      // Capture the viewport and compare only the AppBar's region.
      const active = await page.screenshot({
        clip: barBox,
        path: info.outputPath("toolbar-scrolled.png"),
      });
      await displacement.evaluate((node) => node.setAttribute("scale", "0"));
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      const blur = await page.screenshot({
        clip: barBox,
        path: info.outputPath("toolbar-blur-only.png"),
      });
      await displacement.evaluate(
        (node, scale) => node.setAttribute("scale", scale!),
        scale,
      );
      const changed = await page.evaluate(
        async ([active, blur]) => {
          async function pixels(png: string) {
            const image = new Image();
            image.src = `data:image/png;base64,${png}`;
            await image.decode();
            const canvas = document.createElement("canvas");
            canvas.width = image.width;
            canvas.height = image.height;
            const context = canvas.getContext("2d")!;
            context.drawImage(image, 0, 0);
            return {
              width: image.width,
              height: image.height,
              data: context.getImageData(0, 0, image.width, image.height).data,
            };
          }
          const [a, b] = await Promise.all([pixels(active), pixels(blur)]);
          return a.data.reduce(
            (count, channel, index) =>
              count + (Math.abs(channel - b.data[index]) >= 3 ? 1 : 0),
            0,
          );
        },
        [active.toString("base64"), blur.toString("base64")],
      );
      expect(changed).toBeGreaterThan(10);
    } else {
      await expect(bar).toHaveCSS(
        "backdrop-filter",
        "blur(1.5px) saturate(1.4) brightness(1.05)",
      );
      await expect(page.locator('filter[id^="lq-lens-"]')).toHaveCount(0);
    }
    await expect(bar.getByText("Trail planner")).toHaveCSS("filter", "none");
    const trigger = bar.getByRole("button", { name: "Trail options" });
    await trigger.press("Enter");
    await expect(
      page.getByRole("menu", { name: "Trail options" }),
    ).toBeVisible();
    await page.screenshot({ path: info.outputPath("toolbar-overflow.png") });
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();

    for (const [route, label] of views) {
      await page.goto(`./components/${route}/`);
      await expect(
        page.getByRole("heading", { level: 1, name: label, exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText("Example source", { exact: true }),
      ).toBeVisible();
      if (label === "Dialog")
        await page.getByRole("button", { name: "Review draft" }).press("Enter");
      if (label === "Popover")
        await page
          .getByRole("button", { name: "Open anchored note" })
          .press("Enter");
      if (label === "Tabs")
        await page.getByRole("tab", { name: "Summary" }).press("ArrowRight");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(mode === "dark" ? 375 : 1280);
      await page.screenshot({
        path: info.outputPath(`${route.replace("/", "-")}.png`),
      });
    }
    for (const family of ["button-group", "slider"]) {
      await page.goto(`./components/inputs/${family}/`);
      await expect(
        page.getByText("Example source", { exact: true }),
      ).toBeVisible();
      if (family === "slider") {
        const thumb = page.getByRole("slider", { name: "Minimum volume" });
        await thumb.press("ArrowRight");
        await expect(thumb).toHaveAttribute("aria-valuenow", "21");
      } else {
        await page.getByRole("button", { name: "Large" }).press("Enter");
        await expect(page.getByText("Preview size: Large")).toBeVisible();
      }
      await page.screenshot({ path: info.outputPath(`${family}.png`) });
    }
    await page.goto(`./optics-lab/${mode}/`);
    await expect(page.getByTestId("blur-stage")).toBeVisible();
    await page.screenshot({
      path: info.outputPath("optics-lab.png"),
      fullPage: true,
    });
  });
}

test("searchable gallery previews use the same live controls as component pages", async ({
  page,
}) => {
  await page.goto("./components/");
  const filter = page.getByRole("searchbox", { name: "Filter components" });
  await filter.fill("nothing fits this search");
  await expect(page.getByRole("status")).toHaveText(
    "No components match your search.",
  );
  await filter.fill("Switch");
  await page
    .getByRole("button", { name: "Preview Switch", exact: true })
    .click();
  const control = page.getByRole("switch", { name: "Enabled off" });
  await control.press("Space");
  await expect(control).toBeChecked();
  const inputs = page.getByRole("region", { name: "Inputs" });
  await inputs.getByRole("link", { name: /^Switch/ }).click();
  await expect(
    page.getByRole("heading", { name: "Switch", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByRole("table", { name: /explicit props/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toContainText("Inputs");
});

test("unknown component URLs serve the application’s 404", async ({ page }) => {
  await page.goto("./components/not-a-category/not-a-component/");
  await expect(
    page.getByRole("heading", { name: "Page Not Found" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Documentation" })
    .getByRole("link", { name: "Components", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Components", level: 1 }),
  ).toBeVisible();
});

test("component route retains demo state across design, dark mode and RTL", async ({
  page,
}) => {
  await page.goto("./components/inputs/autocomplete/");
  const control = page.getByRole("combobox", { name: "Accent color" });
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await page.getByRole("option", { name: "Indigo", exact: true }).click();

  await expect(control).toHaveValue("Indigo");
  const node = await control.elementHandle();
  await page.getByText("Appearance", { exact: true }).click();
  await page.getByLabel("Design").selectOption("material3");
  await page.getByLabel("Mode").selectOption("dark");
  await page.getByLabel("Direction").selectOption("rtl");
  await expect(page.locator("[data-prismode-root]")).toHaveAttribute(
    "dir",
    "rtl",
  );
  expect(
    await control.evaluate((element, initial) => element === initial, node),
  ).toBe(true);
  await expect(control).toHaveValue("Indigo");
  await control.fill("Jad");
  await expect(page.getByRole("listbox")).toBeVisible();
  const trigger = await page.locator(".MuiAutocomplete-root").boundingBox();
  const list = await page.getByRole("listbox").boundingBox();
  expect(Math.abs(trigger!.x - list!.x)).toBeLessThan(3);
  await expect(page.getByRole("listbox")).toHaveCSS("direction", "rtl");
  await control.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(control).toBeFocused();
});

test("Appearance stays open when Enter is pressed before hydration", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  let releaseScripts!: () => void;
  const scriptsReady = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route("**/assets/js/*.js", async (route) => {
    await scriptsReady;
    await route.continue();
  });

  const root = page.locator("html");
  const appearance = page.getByText("Appearance", { exact: true });
  const mode = page.locator(".docs-settings").getByLabel("Mode");
  try {
    await page.goto("./components/inputs/button/", { waitUntil: "commit" });
    await expect(root).toHaveAttribute("data-has-hydrated", "false");
    await appearance.press("Enter");
    await expect(mode).toBeVisible();
  } finally {
    releaseScripts();
  }

  await expect(root).toHaveAttribute("data-has-hydrated", "true");
  await expect(mode).toBeVisible();
  await mode.press("Escape");
  await expect(mode).toBeHidden();
  await expect(appearance).toBeFocused();
});

test("Appearance dismisses outside and on navigation, and Escape restores focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto("./components/inputs/button/");
  const appearance = page.getByText("Appearance", { exact: true });
  const mode = page.locator(".docs-settings").getByLabel("Mode");
  const seed = page.getByLabel("Seed");

  await appearance.press("Enter");
  await expect(mode).toBeVisible();
  await mode.selectOption("dark");
  await seed.fill("#777777");
  await expect(mode).toBeVisible();
  await expect(seed).toHaveValue("#777777");

  await mode.press("Escape");
  await expect(mode).toBeHidden();
  await expect(appearance).toBeFocused();

  await appearance.press("Space");
  await expect(mode).toBeVisible();
  await page.getByRole("heading", { name: "Interactive example" }).click();
  await expect(mode).toBeHidden();

  await appearance.click();
  const search = page.getByRole("searchbox", { name: "Search documentation" });
  await search.click();
  await expect(mode).toBeHidden();
  await expect(search).toBeFocused();

  await appearance.click();
  await expect(mode).toBeVisible();
  await page
    .getByRole("navigation", { name: "Documentation" })
    .getByRole("link", { name: "Overview", exact: true })
    .click();
  await expect(page).toHaveURL(/\/$/);
  await expect(mode).toBeHidden();
  await expect(page.getByRole("main")).toBeFocused();

  await appearance.click();
  await expect(mode).toBeVisible();
  await page
    .getByRole("searchbox", { name: "Search documentation" })
    .fill("Button");
  await page
    .getByRole("searchbox", { name: "Search documentation" })
    .press("Enter");
  await expect(
    page.getByRole("heading", { name: "Button", exact: true }),
  ).toBeVisible();
  await expect(mode).toBeHidden();
  await expect(page.getByRole("main")).toBeFocused();

  await appearance.click();
  await expect(mode).toHaveValue("dark");
  await expect(seed).toHaveValue("#777777");
});

test.describe("Appearance on touch screens", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 } });

  test("closes on an outside tap", async ({ page }) => {
    await page.goto("./components/inputs/button/");
    await page.getByText("Appearance", { exact: true }).tap();
    const mode = page.getByLabel("Mode");
    await expect(mode).toBeVisible();
    await page
      .getByRole("heading", { name: "Interactive example" })
      .tap({ position: { x: 10, y: 10 } });
    await expect(mode).toBeHidden();
  });
});

test("Button docs apply Clear optics through the live Appearance selector", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("./components/inputs/button/");
  const appearance = page.getByText("Appearance", { exact: true });
  await appearance.click();
  await page.getByLabel("Mode").selectOption("dark");
  await page.getByLabel("Seed").fill("#5269a5");
  const design = page.getByLabel("Design");
  await design.selectOption("material3");
  await appearance.click();

  const clear = page.getByRole("button", { name: "Shift backdrop" });
  const backdrop = clear.locator("..");
  const painted = ["Delete draft", "Discard", "Save copy", "Keep draft"].map(
    (name) => page.getByRole("button", { name, exact: true }),
  );
  for (const button of [
    ...painted,
    page.getByRole("button", { name: "Save draft", exact: true }),
  ]) {
    await expect(button).toHaveCSS("background-image", "none");
  }
  const layer = (button: Locator) =>
    button.evaluate((element) => {
      const style = getComputedStyle(element, "::before");
      return (
        style.backdropFilter ||
        style.getPropertyValue("-webkit-backdrop-filter") ||
        "none"
      );
    });
  await expect(clear).toHaveAttribute("data-prismode-glass", "clear");
  await expect.poll(() => layer(clear)).toBe("none");
  const node = await clear.elementHandle();
  await clear.click();
  await expect(clear).toHaveAttribute("aria-pressed", "true");
  const pattern = await backdrop.evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.backgroundImage, style.backgroundPosition];
  });
  expect(pattern[0]).toContain("repeating-linear-gradient");
  await page.getByRole("button", { name: "Save copy", exact: true }).click();
  const saved = page.getByRole("button", { name: "Saved", exact: true });
  await expect(saved).toBeVisible();

  await appearance.click();
  await design.selectOption("liquidGlass");
  await appearance.click();
  await clear.scrollIntoViewIfNeeded();
  expect(
    await clear.evaluate((element, original) => element === original, node),
  ).toBe(true);
  await expect(clear).toHaveAttribute("aria-pressed", "true");
  await expect(backdrop).toHaveCSS("background-image", pattern[0]);
  await expect(backdrop).toHaveCSS("background-position", pattern[1]);
  await expect(saved).toBeVisible();
  for (const button of [...painted, saved]) {
    await expect(button).toHaveCSS("background-image", "none");
    await expect(button).toHaveCSS("filter", "none");
    await expect
      .poll(() =>
        button.evaluate(
          (element) => getComputedStyle(element, "::after").boxShadow,
        ),
      )
      .toContain("inset");
  }
  await expect(
    page.getByRole("button", { name: "Disabled", exact: true }),
  ).toBeDisabled();
  await expect(saved).toHaveCSS("backdrop-filter", "none");

  const support = await page.evaluate(() => ({
    refraction:
      ("userAgentData" in navigator || "chrome" in window) &&
      (CSS.supports("backdrop-filter", "url(#lq-probe)") ||
        CSS.supports("-webkit-backdrop-filter", "url(#lq-probe)")),
    blur: CSS.supports(
      "(backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))",
    ),
  }));
  if (support.refraction) {
    await expect.poll(() => layer(clear)).toMatch(/url\(.*lq-lens-/);
    await saved.scrollIntoViewIfNeeded();
    await expect.poll(() => layer(saved)).toMatch(/url\(.*lq-lens-/);
    const id = (await layer(clear)).match(/#([\w-]+)/)![1];
    await expect(
      page.locator(`filter[id="${id}"] feDisplacementMap`),
    ).toHaveAttribute("scale", /^(?=.*[1-9])\d*\.?\d+$/);
  } else {
    await expect
      .poll(() => layer(clear))
      .toBe(support.blur ? "saturate(1.12) blur(0.35px)" : "none");
  }
  await expect
    .poll(() =>
      clear.evaluate(
        (element) => getComputedStyle(element, "::after").boxShadow,
      ),
    )
    .toContain("inset");
});
