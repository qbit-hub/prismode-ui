import { expect, test, type Locator, type TestInfo } from "@playwright/test";

async function activeFilter(target: Locator, suffix: RegExp, pseudo?: string) {
  const read = () =>
    target.evaluate(
      (el, pseudo) =>
        getComputedStyle(el, pseudo).backdropFilter.match(/#([\w-]+)/)?.[1],
      pseudo,
    );
  await expect.poll(read).toMatch(suffix);
  const id = (await read())!;
  const filter = target.page().locator(`filter[id="${id}"]`);
  await expect(filter).toHaveCount(1);
  return { id, filter };
}

async function expectCalibratedLiquefyScale(filter: Locator, strength: number) {
  const minimumSide = Math.min(
    Number(await filter.getAttribute("width")),
    Number(await filter.getAttribute("height")),
  );
  const bezel = Math.min(Math.max(10, minimumSide * 0.22), minimumSide / 2);
  const scale = Number(
    await filter.locator("feDisplacementMap").getAttribute("scale"),
  );
  // Liquefy 1.2 caps the maximum compression at 0.88. The calibrated
  // curve of 1.5 gives a larger excursion without increasing that cap.
  expect(scale).toBeCloseTo((2 * bezel * strength * 0.88) / 1.5);
  expect((scale * 1.5) / (2 * bezel)).toBeLessThan(1);
}

async function measureDisplacement(
  stage: Locator,
  resolveDisplacement: () => Promise<Locator>,
  name: string,
  info: TestInfo,
) {
  await stage.scrollIntoViewIfNeeded();
  const displacement = await resolveDisplacement();
  const scale = await displacement.getAttribute("scale");
  expect(Number(scale)).toBeGreaterThan(0);
  const active = await stage.screenshot({
    path: info.outputPath(`${name}-active.png`),
  });
  await displacement.evaluate((node) => node.setAttribute("scale", "0"));
  try {
    const zero = await stage.screenshot({
      path: info.outputPath(`${name}-zero-scale.png`),
    });
    return await stage.evaluate(
      async (element, { active, zero }) => {
        const target = element
          .querySelector(":scope > .MuiButton-root, :scope > [data-testid]")!
          .getBoundingClientRect();
        const stage = element.getBoundingClientRect();
        const width = Math.floor(target.width - 6);
        const height = Math.floor(target.height - 6);
        const cropX = Math.round(target.left - stage.left) + 3;
        const cropY = Math.round(target.top - stage.top) + 3;
        async function pixels(data: string) {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d")!;
          context.drawImage(image, 0, 0);
          return context.getImageData(cropX, cropY, width, height).data;
        }
        const [warped, flat] = await Promise.all([
          pixels(active),
          pixels(zero),
        ]);
        let changed = 0;
        for (let index = 0; index < warped.length; index += 4) {
          if (Math.abs(warped[index] - flat[index]) > 18) changed++;
        }
        return changed / (width * height);
      },
      { active: active.toString("base64"), zero: zero.toString("base64") },
    );
  } finally {
    await displacement.evaluate(
      (node, scale) => node.setAttribute("scale", scale!),
      scale,
    );
  }
}

for (const [mode, viewport] of [
  ["light", { width: 1200, height: 760 }],
  ["dark", { width: 1200, height: 760 }],
  ["dark", { width: 375, height: 812 }],
] as const) {
  test(`active displacement on a fixed pattern in ${mode} at ${viewport.width}px`, async ({
    page,
  }, info) => {
    if (page.context().browser()?.browserType().name() !== "chromium")
      test.skip(true, "SVG reference optics are enabled only in Chromium");
    await page.setViewportSize(viewport);
    await page.goto(`./optics-lab/benchmark/${mode}/`);
    const previousStage = page.getByTestId("previous-button-stage");
    const layeredStage = page.getByTestId("layered-button-stage");
    const previous = previousStage.getByRole("button", {
      name: "Liquid Glass",
    });
    const layered = layeredStage.getByRole("button", { name: "Liquid Glass" });
    const previousOptics = await activeFilter(previous, /-dalim$/);
    const liquid = await activeFilter(layered, /^lq-lens-/, "::before");
    expect(liquid.id).not.toBe(previousOptics.id);
    await expect(layered).toHaveCSS("height", "56px");
    await expect(previous).toHaveCSS(
      "width",
      await layered.evaluate((el) => getComputedStyle(el).width),
    );
    await expect(layered).toHaveCSS("backdrop-filter", "none");
    await expect(layered).toHaveCSS("filter", "none");
    const layers = await layered.evaluate((el) => {
      const backdrop = getComputedStyle(el, "::before");
      const rim = getComputedStyle(el, "::after");
      return [
        backdrop.pointerEvents,
        rim.pointerEvents,
        backdrop.zIndex,
        rim.zIndex,
        rim.boxShadow,
        rim.backgroundColor,
      ];
    });
    expect(layers.slice(0, 4)).toEqual(["none", "none", "-2", "-1"]);
    expect(layers[4]).toContain("inset");
    expect(layers[5]).toBe("rgba(0, 0, 0, 0)");
    await expect(liquid.filter.locator("feDisplacementMap")).toHaveCount(1);
    await expect(liquid.filter.locator("feImage")).toHaveAttribute(
      "href",
      /^data:image\/png/,
    );
    const liquidMap = liquid.filter.locator("feDisplacementMap");
    await expect(liquidMap).toHaveAttribute("scale", /^[0-9.]+$/);
    await expectCalibratedLiquefyScale(liquid.filter, 0.72);

    const surface = page.getByTestId("sdf-lens");
    const liquefy = page.getByTestId("liquefy-lens");
    const sdf = await activeFilter(surface, /-sdf$/);
    const clipped = await activeFilter(
      page.getByTestId("clipped-lens"),
      /-sdf$/,
    );
    await liquefy.scrollIntoViewIfNeeded();
    const liquefyOptics = await activeFilter(liquefy, /^lq-lens-/);
    expect(sdf.id).not.toBe(clipped.id);
    await expect(surface).toHaveCSS("filter", "none");
    await expect(liquefy).toHaveCSS(
      "width",
      await surface.evaluate((el) => getComputedStyle(el).width),
    );
    const sdfDisplacement = sdf.filter.locator("feDisplacementMap");
    await expect(sdfDisplacement).toHaveAttribute("in", "SourceGraphic");
    await expect(sdfDisplacement).toHaveAttribute("in2", "sdf-map");
    await expect(sdfDisplacement).toHaveAttribute("yChannelSelector", "G");
    await expect(sdf.filter.locator("feImage")).toHaveAttribute(
      "href",
      /^data:image\/png/,
    );
    await expect(liquefyOptics.filter.locator("feImage")).toHaveAttribute(
      "href",
      /^data:image\/png/,
    );
    await expectCalibratedLiquefyScale(liquefyOptics.filter, 0.88);
    const clippedScale = Number(
      await clipped.filter
        .locator('feDisplacementMap[in2="clipped-map"]')
        .getAttribute("scale"),
    );
    expect(clippedScale).toBeCloseTo(
      Number(await sdfDisplacement.getAttribute("scale")) / 4,
    );
    await page.screenshot({
      path: info.outputPath("comparison.png"),
      fullPage: true,
    });

    expect(
      await measureDisplacement(
        layeredStage,
        async () =>
          (await activeFilter(layered, /^lq-lens-/, "::before")).filter.locator(
            "feDisplacementMap",
          ),
        "liquefy-button",
        info,
      ),
    ).toBeGreaterThan(0.015);
    expect(
      await measureDisplacement(
        page.getByTestId("sdf-stage"),
        async () =>
          (await activeFilter(surface, /-sdf$/)).filter.locator(
            "feDisplacementMap",
          ),
        "sdf",
        info,
      ),
    ).toBeGreaterThan(0.035);
    const liquefyStage = page.getByTestId("liquefy-stage");
    await liquefyStage.scrollIntoViewIfNeeded();
    expect(
      await measureDisplacement(
        liquefyStage,
        async () =>
          (await activeFilter(liquefy, /^lq-lens-/)).filter.locator(
            "feDisplacementMap",
          ),
        "liquefy",
        info,
      ),
    ).toBeGreaterThan(0.015);

    await previous.focus();
    await page.keyboard.press("Tab");
    await expect(layered).toBeFocused();
    await expect(layered).toHaveCSS("outline-style", "solid");
    const rimFill = () =>
      layered.evaluate((el) => getComputedStyle(el, "::after").backgroundColor);
    await page.mouse.move(0, 0);
    await expect.poll(rimFill).toBe("rgba(0, 0, 0, 0)");

    await layered.hover();
    await expect(layered).not.toHaveCSS("transform", "none");
    await expect
      .poll(rimFill)
      .toBe(
        mode === "dark"
          ? "rgba(20, 23, 30, 0.68)"
          : "rgba(251, 253, 255, 0.59)",
      );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(layered).toHaveCSS("transform", "none");
    await expect(layered).toBeFocused();

    await page.mouse.move(0, 0);
    await page.getByRole("switch", { name: "Show panel corners" }).check();
    await expect(sdf.filter).toHaveCount(0);
    await expect(surface).toHaveCSS("border-radius", "22px");
    await activeFilter(surface, /-sdf$/);
    await liquefy.scrollIntoViewIfNeeded();
    await activeFilter(liquefy, /^lq-lens-/);
    await page.screenshot({
      path: info.outputPath("panel-corners.png"),
      fullPage: true,
    });
  });
}

test("rebuilds only resized maps and releases them on tiny size or transparency changes", async ({
  page,
}) => {
  if (page.context().browser()?.browserType().name() !== "chromium")
    test.skip(true, "SVG reference optics are enabled only in Chromium");
  await page.goto("./optics-lab/benchmark/light/");
  const surface = page.getByTestId("sdf-lens");
  const other = page.getByTestId("clipped-lens");
  const { id, filter } = await activeFilter(surface, /-sdf$/);
  const otherOptics = await activeFilter(other, /-sdf$/);
  const image = filter.locator("feImage");
  const oldMap = await image.getAttribute("href");
  const otherMap = await otherOptics.filter
    .locator("feImage")
    .getAttribute("href");
  await surface.hover();
  await expect(image).toHaveAttribute("href", oldMap!);
  await surface.evaluate((el) => {
    el.style.width = "180px";
  });
  await expect(filter).toHaveAttribute("width", "180");
  await expect(image).not.toHaveAttribute("href", oldMap!);
  await expect(otherOptics.filter.locator("feImage")).toHaveAttribute(
    "href",
    otherMap!,
  );
  await surface.evaluate((el) => {
    el.style.display = "none";
  });
  await expect(filter).toHaveCount(0);
  await expect(surface).not.toHaveAttribute("data-prismode-sdf");
  await surface.evaluate((el) => {
    el.style.display = "";
  });
  expect((await activeFilter(surface, /-sdf$/)).id).toBe(id);

  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  for (const lens of [surface, other])
    await expect(lens).toHaveCSS("backdrop-filter", "none");
  await expect(filter).toHaveCount(0);
  await expect(otherOptics.filter).toHaveCount(0);
  const button = page.getByTestId("layered-button-stage").getByRole("button");
  await expect
    .poll(() =>
      button.evaluate((el) => getComputedStyle(el, "::before").backdropFilter),
    )
    .toBe("none");
  await page.emulateMedia({ forcedColors: "active" });
  await expect(surface).toHaveCSS("backdrop-filter", "none");
  await expect
    .poll(() =>
      button.evaluate((el) => getComputedStyle(el, "::after").display),
    )
    .toBe("none");
  await cdp.send("Emulation.setEmulatedMedia", { features: [] });
  await page.emulateMedia({ forcedColors: "none" });
  await activeFilter(surface, /-sdf$/);
});

test("keeps readable paint when URL backdrop filtering is unsupported", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (property: string, value?: string) => {
      if (property.endsWith("backdrop-filter") && value?.startsWith("url("))
        return false;
      return value === undefined
        ? supports(property)
        : supports(property, value);
    };
  });
  await page.goto("./optics-lab/benchmark/light/");
  const surface = page.getByTestId("sdf-lens");
  const button = page.getByTestId("layered-button-stage").getByRole("button");
  await expect(surface).toHaveCSS("backdrop-filter", /blur\(12px\).*saturate/);
  await expect
    .poll(() =>
      button.evaluate((el) => getComputedStyle(el, "::before").backdropFilter),
    )
    .toBe("saturate(1.12) blur(0.35px)");
  await expect(page.locator('filter[id*="prismode-"]')).toHaveCount(0);
  await expect(surface).toHaveText("Liquid Glass");
  await button.focus();
  await expect(button).toBeFocused();
});

test("embedded lab follows docs mode and keeps explicit benchmarks", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./optics-lab/");
  const settings = page.getByRole("navigation", {
    name: "Comparison settings",
  });
  const docs = page.locator(".docs");
  const stage = page.getByTestId("previous-button-stage");
  await expect(
    settings.getByRole("link", { name: "Docs mode (dark)" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(stage).toHaveCSS("background-color", "rgb(34, 45, 66)");
  const darkCanvas = await docs.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );

  await settings.getByRole("link", { name: "Light", exact: true }).click();
  await expect(page).toHaveURL(/\/optics-lab\/light\/$/);
  await expect(
    settings.getByRole("link", { name: "Light", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(stage).toHaveCSS("background-color", "rgb(235, 240, 251)");
  await expect(docs).toHaveCSS("background-color", darkCanvas);

  await settings.getByRole("link", { name: "Dark", exact: true }).click();
  await expect(page).toHaveURL(/\/optics-lab\/dark\/$/);
  await expect(
    settings.getByRole("link", { name: "Dark", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(stage).toHaveCSS("background-color", "rgb(34, 45, 66)");

  await settings.getByRole("link", { name: "Docs mode (dark)" }).click();
  await expect(page).toHaveURL(/\/optics-lab\/$/);
  const appearance = page.getByText("Appearance", { exact: true });
  await appearance.click();
  await page.getByLabel("Mode").selectOption("light");
  await page.getByLabel("Direction").selectOption("rtl");
  await appearance.click();
  await expect(
    settings.getByRole("link", { name: "Docs mode (light)" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(stage).toHaveCSS("background-color", "rgb(235, 240, 251)");

  const lens = page.getByTestId("sdf-lens");
  await page.getByRole("button", { name: "Reset positions" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("liquefy-lens")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(lens).toBeFocused();
  await expect(lens).toHaveCSS("direction", "rtl");
  await expect(lens).toHaveCSS("outline-style", "solid");
  const initial = await lens.boundingBox();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  const moved = await lens.boundingBox();
  expect(moved!.x - initial!.x).toBeCloseTo(12);
  expect(moved!.y - initial!.y).toBeCloseTo(-12);
});

function lensGeometry(lens: Locator) {
  return lens.evaluate((element) => {
    const stage = element.parentElement!;
    const lensRect = element.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const style = getComputedStyle(stage);
    return {
      left: lensRect.left - stageRect.left,
      right: stageRect.right - lensRect.right,
      top: lensRect.top - stageRect.top,
      bottom: stageRect.bottom - lensRect.bottom,
      width: lensRect.width,
      height: lensRect.height,
      pattern: [style.backgroundImage, style.backgroundPosition],
    };
  });
}

async function expectStableGeometry(
  lens: Locator,
  expected: Awaited<ReturnType<typeof lensGeometry>>,
) {
  await expect
    .poll(async () => {
      const actual = await lensGeometry(lens);
      return Math.max(
        ...(["left", "right", "top", "bottom", "width", "height"] as const).map(
          (key) => Math.abs(actual[key] - expected[key]),
        ),
      );
    })
    .toBeLessThan(0.01);
  expect((await lensGeometry(lens)).pattern).toEqual(expected.pattern);
}

for (const width of [1200, 375]) {
  test(`all four lenses drag independently within fixed stages at ${width}px`, async ({
    page,
    browserName,
  }) => {
    const viewport = { width, height: 812 };
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./optics-lab/benchmark/dark/");

    const names = ["liquefy", "sdf", "clipped", "blur"] as const;
    const lenses = names.map((name) => page.getByTestId(`${name}-lens`));
    const centered = await Promise.all(lenses.map(lensGeometry));
    expect(
      new Set(centered.map(({ width, height }) => `${width}x${height}`)).size,
    ).toBe(1);
    for (const [index, lens] of lenses.entries()) {
      const name = names[index];
      const initial = centered[index];
      expect(initial.left).toBeCloseTo(initial.right);
      expect(initial.top).toBeCloseTo(initial.bottom);
      await expectStableGeometry(lens, initial);
      await page.getByTestId(`${name}-stage`).scrollIntoViewIfNeeded();
      const attachment =
        name === "sdf" && browserName === "chromium"
          ? await activeFilter(lens, /-sdf$/)
          : undefined;
      const originalFilter = await attachment?.filter.elementHandle();
      const originalMap = await attachment?.filter
        .locator("feImage")
        .getAttribute("href");

      const box = (await lens.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(width - 2, viewport.height - 2, { steps: 8 });
      await page.mouse.up();
      const moved = await lensGeometry(lens);
      expect(moved.left - initial.left).toBeGreaterThan(12);
      expect(moved.top - initial.top).toBeGreaterThan(12);
      expect(moved.right).toBeCloseTo(6);
      expect(moved.bottom).toBeCloseTo(6);
      expect(moved.pattern).toEqual(initial.pattern);
      expect([moved.width, moved.height]).toEqual([
        initial.width,
        initial.height,
      ]);

      await page.mouse.move(2, 2);
      await expectStableGeometry(lens, moved);
      if (attachment) {
        const current = await activeFilter(lens, /-sdf$/);
        expect(current.id).toBe(attachment.id);
        expect(
          await current.filter.evaluate(
            (element, original) => element === original,
            originalFilter,
          ),
        ).toBe(true);
        await expect(current.filter.locator("feImage")).toHaveAttribute(
          "href",
          originalMap!,
        );
      }
    }

    const reset = page.getByRole("button", { name: "Reset positions" });
    await reset.click();
    for (const [index, lens] of lenses.entries())
      await expectStableGeometry(lens, centered[index]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}
